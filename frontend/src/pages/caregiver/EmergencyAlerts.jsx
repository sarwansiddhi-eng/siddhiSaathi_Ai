import { useEffect, useState } from 'react'
import { AlertTriangle, Check, CheckCheck, Clock, Phone } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { emergencyApi, patientApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Badge, Button, Card, EmptyState, Modal, PageHeader, Textarea } from '../../components/ui'
import ContactList from '../../components/ContactList'
import { ageFrom, formatDate, formatDateTime } from '../../utils/format'

const view = { pending: ['red', Clock], acknowledged: ['amber', Check], resolved: ['green', CheckCheck] }
const filters = ['pending', 'acknowledged', 'resolved', 'all']

function PatientDetails({ alert, onClose }) {
  const { t, lang } = useLang()
  const { data, loading, error, reload } = useFetch(() => patientApi.get(alert.patient._id), [alert.patient._id])
  const p = data?.patient
  return (
    <Modal open onClose={onClose} title={alert.patient?.user?.name || t('role.patient')} wide>
      <Async loading={loading} error={error} onRetry={reload}>
        {p && (
          <div className="space-y-4 text-lg">
            {p.dateOfBirth && <p><b>{t('pt.dob')}:</b> {formatDate(p.dateOfBirth, lang)} ({t('pt.age', { n: ageFrom(p.dateOfBirth) })})</p>}
            {p.address && <p><b>{t('pt.address')}:</b> {p.address}</p>}
            {p.medicalNotes && <p><b>{t('pt.notes')}:</b> {p.medicalNotes}</p>}
            <div><h3 className="mb-2 font-extrabold">{t('cg.emergencyContacts')}</h3><ContactList contacts={p.emergencyContacts || []} /></div>
          </div>
        )}
      </Async>
    </Modal>
  )
}

export default function EmergencyAlerts() {
  const { t, lang } = useLang()
  const [status, setStatus] = useState('pending')
  const [details, setDetails] = useState(null)
  const [resolving, setResolving] = useState(null)
  const [note, setNote] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [msg, setMsg] = useState({ tone: '', text: '' })
  const { data, loading, error, reload } = useFetch(() => emergencyApi.list({ ...(status === 'all' ? {} : { status }), limit: 50 }), [status])
  const alerts = data?.alerts || []

  // Keep the list fresh while the page is open.
  useEffect(() => {
    const id = setInterval(reload, 30000)
    return () => clearInterval(id)
  }, [reload])

  const act = async (fn, id) => {
    setBusyId(id)
    try {
      const res = await fn()
      setMsg({ tone: 'success', text: res.message })
      setResolving(null)
      setNote('')
      reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader icon={AlertTriangle} title={t('nav.alerts')} subtitle={t('alerts.subtitle')} />
      <Alert tone="warning" className="mb-4">{t('em.cgDisclaimer')}</Alert>
      <Alert tone={msg.tone || 'info'} className="mb-4">{msg.text}</Alert>
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label={t('common.filter')}>
        {filters.map((f) => (
          <button key={f} onClick={() => setStatus(f)} aria-pressed={status === f} className={`min-h-11 rounded-full px-5 font-bold ${status === f ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>
            {f === 'all' ? t('common.all') : t(`em.status.${f}`)}
          </button>
        ))}
      </div>
      <Async loading={loading} error={error} onRetry={reload}>
        {alerts.length === 0 ? (
          <EmptyState icon={AlertTriangle} title={t('alerts.empty')} />
        ) : (
          <ul className="space-y-4">
            {alerts.map((a) => {
              const [tone, Icon] = view[a.status]
              const name = a.patient?.user?.name
              const phone = a.patient?.user?.phone
              return (
                <li key={a._id}>
                  <Card className={a.status === 'pending' ? 'border-2 border-red-300' : ''}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-extrabold">{name || t('role.patient')}</h2>
                        <p className="text-slate-600">{t('alerts.sent')}: {formatDateTime(a.createdAt, lang)}</p>
                      </div>
                      <Badge tone={tone} icon={Icon}>{t(`em.status.${a.status}`)}</Badge>
                    </div>
                    <p className="mt-3 text-lg">“{a.message}”</p>
                    {a.acknowledgedAt && <p className="text-slate-600">{t('alerts.ackAt')}: {formatDateTime(a.acknowledgedAt, lang)}</p>}
                    {a.resolvedAt && <p className="text-slate-600">{t('alerts.resolvedAt')}: {formatDateTime(a.resolvedAt, lang)}{a.resolutionNote ? ` — ${a.resolutionNote}` : ''}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {phone && <a href={`tel:${phone}`} className="inline-flex min-h-10 items-center gap-2 rounded-2xl bg-brand-700 px-4 text-sm font-bold text-white"><Phone className="h-4 w-4" aria-hidden="true" /> {t('chat.call')} {phone}</a>}
                      {a.patient?._id && <Button size="sm" variant="secondary" onClick={() => setDetails(a)}>{t('alerts.details')}</Button>}
                      {a.status === 'pending' && <Button size="sm" loading={busyId === a._id} onClick={() => act(() => emergencyApi.acknowledge(a._id), a._id)}>{t('alerts.acknowledge')}</Button>}
                      {a.status !== 'resolved' && <Button size="sm" variant="secondary" onClick={() => setResolving(a)}>{t('alerts.resolve')}</Button>}
                    </div>
                  </Card>
                </li>
              )
            })}
          </ul>
        )}
      </Async>
      {details && <PatientDetails alert={details} onClose={() => setDetails(null)} />}
      <Modal open={Boolean(resolving)} onClose={() => setResolving(null)} title={t('alerts.resolve')}>
        <div className="space-y-4">
          <Textarea label={t('alerts.note')} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} />
          <Button loading={busyId === resolving?._id} onClick={() => act(() => emergencyApi.resolve(resolving._id, note.trim()), resolving._id)}>{t('alerts.resolve')}</Button>
        </div>
      </Modal>
    </>
  )
}
