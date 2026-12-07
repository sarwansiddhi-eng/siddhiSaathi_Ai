import { useState } from 'react'
import { Compass, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useActivePatientId } from '../../context/PatientContext'
import useFetch from '../../hooks/useFetch'
import { timelineApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Button, ConfirmDialog, EmptyState, Input, Modal, PageHeader, RequirePatient, Select, Textarea } from '../../components/ui'
import ImageUpload from '../../components/ImageUpload'
import { TimelineList } from '../../components/Timeline'
import { TIMELINE_CATEGORIES } from '../../utils/constants'
import { toInputDate } from '../../utils/format'

function EventForm({ patientId, event, onSaved, onCancel }) {
  const { t } = useLang()
  const [f, setF] = useState({ title: event?.title || '', description: event?.description || '', category: event?.category || 'family', eventDate: toInputDate(event?.eventDate) })
  const [image, setImage] = useState({ imageUrl: event?.imageUrl || '', imagePublicId: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!f.title.trim()) next.title = t('val.titleRequired')
    if (!f.eventDate) next.eventDate = t('val.dateRequired')
    setErrors(next)
    setServerError('')
    if (Object.keys(next).length) return
    // An unchanged existing photo keeps its stored id on the server, so only send image fields when they changed.
    const imageChanged = image.imageUrl !== (event?.imageUrl || '')
    const body = { title: f.title.trim(), description: f.description.trim(), category: f.category, eventDate: f.eventDate, ...(imageChanged || !event ? image : {}) }
    setSaving(true)
    try {
      const res = event ? await timelineApi.update(event.id, body) : await timelineApi.create({ ...body, patientId })
      onSaved(res)
    } catch (err) {
      setServerError(errorMessage(err, t))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Alert tone="error">{serverError}</Alert>
      <Input label={t('memory.title')} value={f.title} onChange={set('title')} error={errors.title} maxLength={200} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={t('memory.eventDate')} type="date" value={f.eventDate} onChange={set('eventDate')} error={errors.eventDate} required />
        <Select label={t('memory.category')} value={f.category} onChange={set('category')}>{TIMELINE_CATEGORIES.map((c) => <option key={c} value={c}>{t(`jcat.${c}`)}</option>)}</Select>
      </div>
      <Textarea label={t('memory.description')} value={f.description} onChange={set('description')} maxLength={5000} />
      <ImageUpload patientId={patientId} value={image} onChange={setImage} />
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" loading={saving}>{t('common.save')}</Button>
      </div>
    </form>
  )
}

function Content() {
  const { t } = useLang()
  const pid = useActivePatientId()
  const [form, setForm] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ tone: '', text: '' })
  // includeMemories=false: this page manages life events only; approved dated memories appear automatically for the patient.
  const { data, loading, error, reload } = useFetch(() => timelineApi.forPatient(pid, { includeMemories: false }), [pid])
  const items = data?.timeline || []

  const remove = async () => {
    setBusy(true)
    try {
      const res = await timelineApi.remove(deleting.id)
      setMsg({ tone: 'success', text: res.message })
      reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setBusy(false)
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader icon={Compass} title={t('nav.journeyManage')} subtitle={t('journey.cgSubtitle')} actions={<Button onClick={() => setForm('new')}><Plus className="h-5 w-5" aria-hidden="true" /> {t('journey.add')}</Button>} />
      <Alert tone={msg.tone || 'info'} className="mb-4">{msg.text}</Alert>
      <Async loading={loading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState icon={Compass} title={t('journey.emptyCg')} text={t('journey.emptyCgText')} action={<Button onClick={() => setForm('new')}>{t('journey.add')}</Button>} />
        ) : (
          <TimelineList items={items} renderActions={(item) => (
            <div className="flex flex-wrap gap-2 pt-2">
              <Button size="sm" variant="secondary" onClick={() => setForm(item)}><Pencil className="h-4 w-4" aria-hidden="true" /> {t('common.edit')}</Button>
              <Button size="sm" variant="ghost" onClick={() => setDeleting(item)}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t('common.delete')}</Button>
            </div>
          )} />
        )}
      </Async>
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form === 'new' ? t('journey.add') : t('journey.edit')} wide>
        {form && <EventForm patientId={pid} event={form === 'new' ? null : form} onCancel={() => setForm(null)} onSaved={(res) => { setForm(null); setMsg({ tone: 'success', text: res.message }); reload() }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} danger loading={busy} title={t('common.delete')} message={t('memory.deleteText', { title: deleting?.title })} onConfirm={remove} onClose={() => setDeleting(null)} />
    </>
  )
}

export default function TimelineManager() {
  return <RequirePatient><Content /></RequirePatient>
}
