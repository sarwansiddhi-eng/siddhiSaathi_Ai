import { useState } from 'react'
import { Bell, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useActivePatientId } from '../../context/PatientContext'
import useFetch from '../../hooks/useFetch'
import { reminderApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Badge, Button, ConfirmDialog, EmptyState, Input, Modal, PageHeader, RequirePatient, Select, Textarea } from '../../components/ui'
import { REMINDER_TYPES, REPEATS, WEEKDAYS, iconForReminder } from '../../utils/constants'
import { formatClock, toInputDate } from '../../utils/format'

function ReminderForm({ patientId, reminder, onSaved, onCancel }) {
  const { t } = useLang()
  const [f, setF] = useState({
    title: reminder?.title || '', description: reminder?.description || '', type: reminder?.type || 'water', reminderTime: reminder?.reminderTime || '09:00',
    repeat: reminder?.repeat || 'daily', startDate: toInputDate(reminder?.startDate) || new Date().toISOString().slice(0, 10), endDate: toInputDate(reminder?.endDate),
  })
  const [days, setDays] = useState(reminder?.days || [])
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const toggleDay = (d) => setDays((list) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d]))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!f.title.trim()) next.title = t('val.titleRequired')
    if (!f.reminderTime) next.reminderTime = t('val.timeRequired')
    if (f.endDate && f.endDate < f.startDate) next.endDate = t('val.endDate')
    setErrors(next)
    setServerError('')
    if (Object.keys(next).length) return
    const body = {
      title: f.title.trim(), description: f.description.trim(), type: f.type, reminderTime: f.reminderTime, repeat: f.repeat,
      days: f.repeat === 'weekly' ? days : [], startDate: f.startDate, endDate: f.endDate || null,
    }
    setSaving(true)
    try {
      const res = reminder ? await reminderApi.update(reminder._id, body) : await reminderApi.create({ ...body, patientId })
      onSaved(res)
    } catch (err) {
      setServerError(errorMessage(err, t))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Alert tone="error">{serverError}</Alert>
      <Input label={t('rem.title')} value={f.title} onChange={set('title')} error={errors.title} maxLength={200} required />
      <Textarea label={t('rem.note')} value={f.description} onChange={set('description')} rows={2} hint={f.type === 'medicine' ? t('rem.medicineHint') : undefined} maxLength={2000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('rem.type')} value={f.type} onChange={set('type')}>{REMINDER_TYPES.map((x) => <option key={x} value={x}>{t(`rtype.${x}`)}</option>)}</Select>
        <Input label={t('rem.time')} type="time" value={f.reminderTime} onChange={set('reminderTime')} error={errors.reminderTime} required />
        <Select label={t('rem.repeat')} value={f.repeat} onChange={set('repeat')}>{REPEATS.map((x) => <option key={x} value={x}>{t(`repeat.${x}`)}</option>)}</Select>
        <Input label={t('rem.startDate')} type="date" value={f.startDate} onChange={set('startDate')} />
      </div>
      {f.repeat === 'weekly' && (
        <fieldset>
          <legend className="mb-2 text-base font-bold">{t('rem.days')}</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} onClick={() => toggleDay(d)} className={`min-h-11 rounded-full px-4 font-bold ${days.includes(d) ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>{t(`day.${d}`)}</button>
            ))}
          </div>
        </fieldset>
      )}
      <Input label={t('rem.endDate')} type="date" value={f.endDate} onChange={set('endDate')} error={errors.endDate} hint={t('rem.endHint')} />
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" loading={saving}>{t('common.save')}</Button>
      </div>
    </form>
  )
}

function Content() {
  const { t, lang } = useLang()
  const pid = useActivePatientId()
  const [form, setForm] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [msg, setMsg] = useState({ tone: '', text: '' })
  const { data, loading, error, reload } = useFetch(() => reminderApi.forPatient(pid, { status: 'all' }), [pid])
  const reminders = data?.reminders || []

  const act = async (fn, id) => {
    setBusyId(id)
    try {
      const res = await fn()
      setMsg({ tone: 'success', text: res.message })
      reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setBusyId(null)
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader icon={Bell} title={t('nav.reminders')} subtitle={t('rem.cgSubtitle')} actions={<Button onClick={() => setForm('new')}><Plus className="h-5 w-5" aria-hidden="true" /> {t('rem.add')}</Button>} />
      <Alert tone={msg.tone || 'info'} className="mb-4">{msg.text}</Alert>
      <Async loading={loading} error={error} onRetry={reload}>
        {reminders.length === 0 ? (
          <EmptyState icon={Bell} title={t('rem.emptyCg')} text={t('rem.emptyCgText')} action={<Button onClick={() => setForm('new')}>{t('rem.add')}</Button>} />
        ) : (
          <ul className="space-y-3">
            {reminders.map((r) => {
              const Icon = iconForReminder(r.type)
              return (
                <li key={r._id} className={`flex flex-col gap-3 rounded-2xl border-2 bg-white p-4 md:flex-row md:items-center ${r.isActive ? 'border-brand-100' : 'border-slate-200 opacity-80'}`}>
                  <div className="flex flex-1 items-start gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-lg font-extrabold">{r.title}</p>
                      <p className="text-slate-700">{formatClock(r.reminderTime, lang)} · {t(`repeat.${r.repeat}`)}{r.repeat === 'weekly' && r.days?.length ? ` (${r.days.map((d) => t(`day.${d}`)).join(', ')})` : ''}</p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <Badge tone="teal">{t(`rtype.${r.type}`)}</Badge>
                        {!r.isActive && <Badge tone="slate">{t('rem.disabled')}</Badge>}
                        {r.completedToday && <Badge tone="green">{t('rem.doneToday')}</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button role="switch" aria-checked={r.isActive} disabled={busyId === r._id} onClick={() => act(() => reminderApi.toggle(r._id), r._id)} className={`flex min-h-11 items-center gap-2 rounded-full px-4 font-bold ${r.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-800'}`}>
                      <span className={`inline-block h-4 w-4 rounded-full ${r.isActive ? 'bg-emerald-600' : 'bg-slate-500'}`} aria-hidden="true" />{r.isActive ? t('rem.enabled') : t('rem.disabled')}
                    </button>
                    <Button size="sm" variant="secondary" onClick={() => setForm(r)}><Pencil className="h-4 w-4" aria-hidden="true" /> {t('common.edit')}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(r)}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t('common.delete')}</Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Async>
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form === 'new' ? t('rem.add') : t('rem.edit')} wide>
        {form && <ReminderForm patientId={pid} reminder={form === 'new' ? null : form} onCancel={() => setForm(null)} onSaved={(res) => { setForm(null); setMsg({ tone: 'success', text: res.message }); reload() }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} danger loading={busyId === deleting?._id} title={t('common.delete')} message={t('rem.deleteText', { title: deleting?.title })} onConfirm={() => act(() => reminderApi.remove(deleting._id), deleting._id)} onClose={() => setDeleting(null)} />
    </>
  )
}

export default function ReminderManager() {
  return <RequirePatient><Content /></RequirePatient>
}
