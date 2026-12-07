import { Link } from 'react-router-dom'
import { AlertTriangle, Bell, Compass, Gamepad2, Image, MessageCircle, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { activityApi, patientApi, reminderApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Async, Card } from '../../components/ui'
import ReminderItem from '../../components/ReminderItem'
import { ageFrom, formatDate, formatDateTime } from '../../utils/format'
import { useState } from 'react'

const tiles = [
  { to: '/patient/memories', icon: Image, label: 'nav.memoryWorld', tone: 'bg-violet-100 text-violet-800' },
  { to: '/patient/games', icon: Gamepad2, label: 'nav.games', tone: 'bg-emerald-100 text-emerald-800' },
  { to: '/patient/talk', icon: MessageCircle, label: 'nav.talk', tone: 'bg-sky-100 text-sky-800' },
  { to: '/patient/journey', icon: Compass, label: 'nav.journey', tone: 'bg-amber-100 text-amber-900' },
  { to: '/patient/routine', icon: Bell, label: 'nav.routine', tone: 'bg-brand-100 text-brand-800' },
  { to: '/patient/emergency', icon: AlertTriangle, label: 'nav.emergency', tone: 'bg-red-100 text-red-900' },
]

export default function PatientDashboard() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const pid = user.patientId
  const profile = useFetch(() => patientApi.me(), [])
  const today = useFetch(() => reminderApi.today(pid), [pid])
  const recent = useFetch(() => activityApi.history(pid, { limit: 5 }), [pid])
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  const hour = new Date().getHours()
  const greeting = hour < 12 ? t('greet.morning') : hour < 17 ? t('greet.afternoon') : t('greet.evening')
  const p = profile.data?.patient
  const reminders = (today.data?.reminders || []).slice(0, 4)

  const toggle = async (r) => {
    setBusyId(r._id)
    setActionError('')
    try {
      await reminderApi.complete(r._id, !(r.completedToday ?? r.isCompleted))
      today.reload()
    } catch (err) {
      setActionError(errorMessage(err, t))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-600 p-6 text-white shadow-soft sm:p-8">
        <p className="text-lg text-brand-100">{formatDate(new Date(), lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">{greeting}, {user.name}!</h1>
        <p className="mt-2 text-lg text-brand-50">{t('dash.welcomePatient')}</p>
      </section>

      <section aria-label={t('dash.quick')} className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {tiles.map(({ to, icon: Icon, label, tone }) => (
          <Link key={to} to={to} className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-3xl border border-brand-100 bg-white p-4 text-center shadow-soft transition-transform hover:-translate-y-1">
            <span className={`flex h-16 w-16 items-center justify-center rounded-2xl ${tone}`}><Icon className="h-9 w-9" aria-hidden="true" /></span>
            <span className="text-xl font-extrabold leading-tight">{t(label)}</span>
          </Link>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold">{t('dash.todayReminders')}</h2>
            <Link to="/patient/routine" className="font-bold text-brand-700 underline">{t('common.viewAll')}</Link>
          </div>
          {actionError && <p role="alert" className="mb-3 font-bold text-red-700">{actionError}</p>}
          <Async loading={today.loading} error={today.error} onRetry={today.reload}>
            {reminders.length ? <ul className="space-y-3">{reminders.map((r) => <ReminderItem key={r._id} reminder={r} onToggle={toggle} busy={busyId === r._id} />)}</ul> : <p className="text-lg text-slate-600">{t('rem.noneToday')}</p>}
          </Async>
        </Card>

        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-extrabold"><UserRound className="h-6 w-6 text-brand-700" aria-hidden="true" /> {t('dash.myProfile')}</h2>
          <Async loading={profile.loading} error={profile.error} onRetry={profile.reload}>
            <dl className="space-y-2 text-lg">
              <div><dt className="font-bold">{t('auth.name')}</dt><dd>{user.name}</dd></div>
              {p?.dateOfBirth && <div><dt className="font-bold">{t('pt.dob')}</dt><dd>{formatDate(p.dateOfBirth, lang)} ({t('pt.age', { n: ageFrom(p.dateOfBirth) })})</dd></div>}
              {p?.caregiver?.name && <div><dt className="font-bold">{t('role.caregiver')}</dt><dd>{p.caregiver.name}</dd></div>}
            </dl>
          </Async>
        </Card>
      </div>

      <Card>
        <h2 className="mb-4 text-2xl font-extrabold">{t('dash.recent')}</h2>
        <Async loading={recent.loading} error={recent.error} onRetry={recent.reload}>
          {(recent.data?.activities || []).length === 0 ? <p className="text-lg text-slate-600">{t('dash.noActivity')}</p> : (
            <ul className="divide-y divide-brand-100">
              {recent.data.activities.map((a) => (
                <li key={a.sessionId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-lg">
                  <span className="font-bold">{t('game.mc.title')}</span>
                  <span>{t('game.score', { correct: a.correctAnswers, total: a.totalQuestions })}</span>
                  <span className="text-slate-600">{formatDateTime(a.completedAt || a.createdAt, lang)}</span>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>
    </div>
  )
}
