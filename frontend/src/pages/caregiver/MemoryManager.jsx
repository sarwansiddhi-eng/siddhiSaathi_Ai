import { useState } from 'react'
import { Check, Clock, Image as ImageIcon, Pencil, Plus, Trash2, X, XCircle } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { useActivePatientId } from '../../context/PatientContext'
import useFetch from '../../hooks/useFetch'
import { memoryApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Badge, Button, ConfirmDialog, EmptyState, Input, Modal, PageHeader, RequirePatient, Select, Textarea } from '../../components/ui'
import ImageUpload from '../../components/ImageUpload'
import { MemoryImage, PeopleLine } from '../../components/MemoryCard'
import { MEMORY_CATEGORIES } from '../../utils/constants'
import { formatDate, toInputDate } from '../../utils/format'

const statuses = ['all', 'pending', 'approved', 'rejected']
const statusView = { pending: ['amber', Clock], approved: ['green', Check], rejected: ['red', XCircle] }

function MemoryForm({ patientId, memory, onSaved, onCancel }) {
  const { t } = useLang()
  const [f, setF] = useState({ title: memory?.title || '', description: memory?.description || '', category: memory?.category || 'family', eventDate: toInputDate(memory?.eventDate) })
  const [people, setPeople] = useState((memory?.people || []).map((p) => ({ name: p.name || '', relationship: p.relationship || '' })))
  const [image, setImage] = useState({ imageUrl: memory?.imageUrl || '', imagePublicId: memory?.imagePublicId || '' })
  const [error, setError] = useState('')
  const [titleError, setTitleError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const setPerson = (i, k, v) => setPeople((list) => list.map((p, idx) => (idx === i ? { ...p, [k]: v } : p)))

  const submit = async (e) => {
    e.preventDefault()
    if (!f.title.trim()) return setTitleError(t('val.titleRequired'))
    setTitleError('')
    setError('')
    const body = {
      title: f.title.trim(), description: f.description.trim(), category: f.category,
      people: people.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), relationship: p.relationship.trim() })),
      eventDate: f.eventDate || null, ...image,
    }
    setSaving(true)
    try {
      const res = memory ? await memoryApi.update(memory._id, body) : await memoryApi.create({ ...body, patientId })
      onSaved(res)
    } catch (err) {
      setError(errorMessage(err, t))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Alert tone="error">{error}</Alert>
      {memory && <Alert tone="info">{t('memory.editResets')}</Alert>}
      <Input label={t('memory.title')} value={f.title} onChange={set('title')} error={titleError} maxLength={200} required />
      <Textarea label={t('memory.description')} value={f.description} onChange={set('description')} maxLength={5000} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label={t('memory.category')} value={f.category} onChange={set('category')}>
          {MEMORY_CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
        </Select>
        <Input label={t('memory.eventDate')} type="date" value={f.eventDate} onChange={set('eventDate')} />
      </div>
      <div>
        <h3 className="mb-2 text-base font-bold">{t('memory.people')}</h3>
        <div className="space-y-3">
          {people.map((p, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <Input label={t('auth.name')} value={p.name} onChange={(e) => setPerson(i, 'name', e.target.value)} />
              <Input label={t('pt.relationship')} value={p.relationship} onChange={(e) => setPerson(i, 'relationship', e.target.value)} />
              <button type="button" onClick={() => setPeople(people.filter((_, idx) => idx !== i))} aria-label={t('common.remove')} className="mb-0.5 flex h-12 w-12 items-center justify-center rounded-2xl hover:bg-red-50"><X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
          ))}
          <Button variant="secondary" size="sm" onClick={() => setPeople([...people, { name: '', relationship: '' }])}><Plus className="h-4 w-4" aria-hidden="true" /> {t('memory.addPerson')}</Button>
        </div>
      </div>
      <ImageUpload patientId={patientId} value={image} onChange={setImage} />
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
  const [status, setStatus] = useState('all')
  const [form, setForm] = useState(null) // null | 'new' | memory
  const [deleting, setDeleting] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [msg, setMsg] = useState({ tone: '', text: '' })
  const { data, loading, error, reload } = useFetch(() => memoryApi.forPatient(pid, { status }), [pid, status])
  const memories = data?.memories || []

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
      <PageHeader icon={ImageIcon} title={t('nav.memories')} subtitle={t('memory.cgSubtitle')} actions={<Button onClick={() => setForm('new')}><Plus className="h-5 w-5" aria-hidden="true" /> {t('memory.add')}</Button>} />
      <Alert tone={msg.tone || 'info'} className="mb-4">{msg.text}</Alert>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label={t('common.filter')}>
        {statuses.map((s) => (
          <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s} className={`min-h-11 rounded-full px-5 font-bold ${status === s ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>
            {s === 'all' ? t('common.all') : t(`status.${s}`)}
          </button>
        ))}
      </div>
      <Async loading={loading} error={error} onRetry={reload}>
        {memories.length === 0 ? (
          <EmptyState icon={ImageIcon} title={t('memory.emptyCg')} text={t('memory.emptyCgText')} action={<Button onClick={() => setForm('new')}>{t('memory.add')}</Button>} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {memories.map((m) => {
              const [tone, Icon] = statusView[m.approvalStatus] || statusView.pending
              return (
                <article key={m._id} className="flex flex-col overflow-hidden rounded-3xl border border-brand-100 bg-white shadow-soft">
                  <MemoryImage memory={m} className="h-44" />
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex flex-wrap gap-2"><Badge tone={tone} icon={Icon}>{t(`status.${m.approvalStatus}`)}</Badge><Badge tone="violet">{t(`cat.${m.category}`)}</Badge></div>
                    <h2 className="text-xl font-extrabold">{m.title}</h2>
                    {m.eventDate && <p className="text-slate-600">{formatDate(m.eventDate, lang)}</p>}
                    <p className="line-clamp-3 text-slate-700">{m.description}</p>
                    <PeopleLine people={m.people} />
                    <div className="mt-auto flex flex-wrap gap-2 pt-3">
                      {m.approvalStatus !== 'approved' && <Button size="sm" loading={busyId === m._id} onClick={() => act(() => memoryApi.approve(m._id), m._id)}><Check className="h-4 w-4" aria-hidden="true" /> {t('memory.approve')}</Button>}
                      {m.approvalStatus !== 'rejected' && <Button size="sm" variant="secondary" disabled={busyId === m._id} onClick={() => act(() => memoryApi.reject(m._id), m._id)}><X className="h-4 w-4" aria-hidden="true" /> {t('memory.reject')}</Button>}
                      <Button size="sm" variant="secondary" onClick={() => setForm(m)}><Pencil className="h-4 w-4" aria-hidden="true" /> {t('common.edit')}</Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(m)}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t('common.delete')}</Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </Async>
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form === 'new' ? t('memory.add') : t('memory.edit')} wide>
        {form && <MemoryForm patientId={pid} memory={form === 'new' ? null : form} onCancel={() => setForm(null)} onSaved={(res) => { setForm(null); setMsg({ tone: 'success', text: res.message }); reload() }} />}
      </Modal>
      <ConfirmDialog open={Boolean(deleting)} danger loading={busyId === deleting?._id} title={t('common.delete')} message={t('memory.deleteText', { title: deleting?.title })} onConfirm={() => act(() => memoryApi.remove(deleting._id), deleting._id)} onClose={() => setDeleting(null)} />
    </>
  )
}

export default function MemoryManager() {
  return <RequirePatient><Content /></RequirePatient>
}
