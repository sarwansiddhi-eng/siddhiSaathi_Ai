import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BarChart3, Bell, Check, Image, UserPlus, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { usePatients } from '../../context/PatientContext'
import useFetch from '../../hooks/useFetch'
import { activityApi, emergencyApi, memoryApi, reminderApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Badge, Button, Card, RequirePatient } from '../../components/ui'
import ReminderItem from '../../components/ReminderItem'
import { ageFrom, formatDate, formatDateTime, initials, patientName } from '../../utils/format'

function Content() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const { patients, selected, select } = usePatients()
  const pid = selected._id
  const [busyId, setBusyId] = useState(null)
  const [msg, setMsg] = useState({ tone: '', text: '' })

  const overview = useFetch(() => activityApi.overview(), [])
  const alerts = useFetch(() => emergencyApi.list({ status: 'pending', limit: 3 }), [])
  const reminders = useFetch(() => reminderApi.today(pid), [pid])
  // Pending memories for every patient of this caregiver.
  const pending = useFetch(async () => {
    const results = await Promise.all(patients.map((p) => memoryApi.forPatient(p._id, { status: 'pending' }).then((r) => r.memories.map((m) => ({ ...m, patientName: patientName(p) })))))
    return results.flat()
  }, [patients.map((p) => p._id).join(',')])

  const review = async (fn, id) => {
    setBusyId(id)
    try {
      await fn()
      pending.reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setBusyId(null)
    }
  }

  const stats = overview.data?.patients || []
  const nameFor = (id) => patientName(patients.find((p) => p._id === id))
  const upcoming = (reminders.data?.reminders || []).filter((r) => !r.completedToday).slice(0, 5)
  const pendingAlerts = alerts.data?.pendingCount || 0

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-600 p-6 text-white shadow-soft sm:p-8">
        <p className="text-brand-100">{formatDate(new Date(), lang, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="mt-1 text-3xl font-extrabold">{t('dash.welcomeCg', { name: user.name })}</h1>
        <p className="mt-1 text-brand-50">{t('dash.cgSubtitle')}</p>
        <div className="mt-5 flex flex-wrap gap-3" aria-label={t('dash.quick')}>
          <Button to="/caregiver/memories" variant="secondary" size="sm"><Image className="h-4 w-4" aria-hidden="true" /> {t('memory.add')}</Button>
          <Button to="/caregiver/reminders" variant="secondary" size="sm"><Bell className="h-4 w-4" aria-hidden="true" /> {t('rem.add')}</Button>
          <Button to="/caregiver/patients" variant="secondary" size="sm"><UserPlus className="h-4 w-4" aria-hidden="true" /> {t('cg.addPatient')}</Button>
          <Button to="/caregiver/reports" variant="secondary" size="sm"><BarChart3 className="h-4 w-4" aria-hidden="true" /> {t('nav.reports')}</Button>
        </div>
      </section>

      <Async loading={alerts.loading} error={alerts.error} onRetry={alerts.reload}>
        {pendingAlerts > 0 && (
          <Alert tone="error">
            <p className="text-lg font-extrabold">{t('dash.alertsPending', { n: pendingAlerts })}</p>
            <ul className="mt-1">{alerts.data.alerts.map((a) => <li key={a._id}>{a.patient?.user?.name} — {formatDateTime(a.createdAt, lang)}</li>)}</ul>
            <Link to="/caregiver/alerts" className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-800 px-4 font-bold text-white"><AlertTriangle className="h-4 w-4" aria-hidden="true" /> {t('dash.viewAlerts')}</Link>
          </Alert>
        )}
      </Async>

      <section aria-label={t('dash.patientOverview')}>
        <h2 className="mb-3 text-2xl font-extrabold">{t('dash.patientOverview')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {patients.map((p) => {
            const st = stats.find((s) => s.patientId === p._id)
            return (
              <Card key={p._id} className={p._id === pid ? 'ring-4 ring-brand-300' : ''}>
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 font-extrabold text-violet-800" aria-hidden="true">{initials(patientName(p))}</span>
                  <div className="min-w-0"><p className="truncate text-lg font-extrabold">{patientName(p)}</p><p className="text-slate-600">{p.dateOfBirth ? t('pt.age', { n: ageFrom(p.dateOfBirth) }) : ''}</p></div>
                </div>
                <p className="mt-3 text-slate-700">{st ? t('dash.weekSummary', { games: st.gamesPlayed, acc: st.accuracyPercent }) : ''}</p>
                <p className="text-sm text-slate-600">{st?.lastPlayedAt ? t('dash.lastPlayed', { when: formatDateTime(st.lastPlayedAt, lang) }) : t('dash.noGamesYet')}</p>
                {p._id === pid ? <div className="mt-3"><Badge tone="green" icon={Check}>{t('cg.selected')}</Badge></div> : <Button size="sm" className="mt-3" onClick={() => select(p._id)}>{t('cg.select')}</Button>}
              </Card>
            )
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-xl font-extrabold">{t('dash.pendingApprovals')}</h2>
          <Alert tone={msg.tone || 'info'} className="mb-3">{msg.text}</Alert>
          <Async loading={pending.loading} error={pending.error} onRetry={pending.reload}>
            {(pending.data || []).length === 0 ? <p className="text-slate-600">{t('dash.noPending')}</p> : (
              <ul className="space-y-3">
                {pending.data.slice(0, 5).map((m) => (
                  <li key={m._id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 p-3">
                    <div className="min-w-0"><p className="truncate font-extrabold">{m.title}</p><p className="text-sm text-slate-700">{m.patientName}</p></div>
                    <div className="flex gap-2">
                      <Button size="sm" loading={busyId === m._id} onClick={() => review(() => memoryApi.approve(m._id), m._id)}><Check className="h-4 w-4" aria-hidden="true" /> {t('memory.approve')}</Button>
                      <Button size="sm" variant="secondary" disabled={busyId === m._id} onClick={() => review(() => memoryApi.reject(m._id), m._id)}><X className="h-4 w-4" aria-hidden="true" /> {t('memory.reject')}</Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Async>
          <Link to="/caregiver/memories" className="mt-3 inline-block font-bold text-brand-700 underline">{t('common.viewAll')}</Link>
        </Card>

        <Card>
          <h2 className="mb-3 text-xl font-extrabold">{t('dash.upcomingReminders', { name: patientName(selected) })}</h2>
          <Async loading={reminders.loading} error={reminders.error} onRetry={reminders.reload}>
            {upcoming.length === 0 ? <p className="text-slate-600">{t('rem.noneToday')}</p> : <ul className="space-y-3">{upcoming.map((r) => <ReminderItem key={r._id} reminder={r} />)}</ul>}
          </Async>
          <Link to="/caregiver/reminders" className="mt-3 inline-block font-bold text-brand-700 underline">{t('common.viewAll')}</Link>
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 text-xl font-extrabold">{t('dash.recentActivity')}</h2>
        <Async loading={overview.loading} error={overview.error} onRetry={overview.reload}>
          {stats.every((s) => s.gamesPlayed === 0) ? <p className="text-slate-600">{t('dash.noActivity')}</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left">
                <caption className="sr-only">{t('dash.recentActivity')}</caption>
                <thead><tr className="border-b-2 border-brand-100"><th className="py-2 pr-3">{t('role.patient')}</th><th className="py-2 pr-3">{t('rep.games')}</th><th className="py-2 pr-3">{t('rep.accuracy')}</th><th className="py-2">{t('rep.avgScore')}</th></tr></thead>
                <tbody>{stats.map((s) => <tr key={s.patientId} className="border-b border-brand-50"><td className="py-2 pr-3 font-bold">{nameFor(s.patientId) || s.name}</td><td className="py-2 pr-3">{s.gamesPlayed}</td><td className="py-2 pr-3">{s.accuracyPercent}%</td><td className="py-2">{s.averageScore}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Async>
        <p className="mt-3 text-sm text-slate-600">{t('dash.last7')}</p>
      </Card>
    </div>
  )
}

export default function CaregiverDashboard() {
  return <RequirePatient><Content /></RequirePatient>
}
