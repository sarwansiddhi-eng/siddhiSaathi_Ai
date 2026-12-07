import { useState } from 'react'
import { Bell } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { reminderApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, EmptyState, PageHeader } from '../../components/ui'
import ReminderItem from '../../components/ReminderItem'

function Section({ title, items, onToggle, busyId }) {
  if (!items.length) return null
  return (
    <section className="mb-7" aria-label={title}>
      <h2 className="mb-3 text-xl font-extrabold">{title}</h2>
      <ul className="space-y-3">{items.map((r) => <ReminderItem key={r._id} reminder={r} onToggle={onToggle} busy={busyId === r._id} />)}</ul>
    </section>
  )
}

export default function DailyRoutine() {
  const { t } = useLang()
  const { user } = useAuth()
  const pid = user.patientId
  const today = useFetch(() => reminderApi.today(pid), [pid])
  const all = useFetch(() => reminderApi.forPatient(pid), [pid])
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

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

  const list = today.data?.reminders || []
  const todayIds = new Set(list.map((r) => r._id))
  const dueNow = list.filter((r) => r.dueNow && !r.completedToday)
  const later = list.filter((r) => !r.dueNow && !r.completedToday)
  const done = list.filter((r) => r.completedToday)
  const coming = (all.data?.reminders || []).filter((r) => !todayIds.has(r._id) && !r.isCompleted)

  return (
    <>
      <PageHeader icon={Bell} title={t('nav.routine')} subtitle={t('rem.patientSubtitle')} />
      <Alert tone="error" className="mb-4">{actionError}</Alert>
      <Async loading={today.loading || all.loading} error={today.error || all.error} onRetry={() => { today.reload(); all.reload() }}>
        {!list.length && !coming.length ? (
          <EmptyState icon={Bell} title={t('rem.emptyPatient')} text={t('rem.emptyPatientText')} />
        ) : (
          <>
            <Section title={t('rem.dueNowTitle')} items={dueNow} onToggle={toggle} busyId={busyId} />
            <Section title={t('rem.laterToday')} items={later} onToggle={toggle} busyId={busyId} />
            <Section title={t('rem.completed')} items={done} onToggle={toggle} busyId={busyId} />
            <Section title={t('rem.upcoming')} items={coming} busyId={busyId} />
            {list.some((r) => r.type === 'medicine') && <p className="text-slate-600">{t('rem.medicineNote')}</p>}
          </>
        )}
      </Async>
    </>
  )
}
