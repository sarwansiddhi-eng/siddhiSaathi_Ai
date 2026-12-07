import { useState } from 'react'
import { KeyRound, Pencil, Phone, Trash2, UserPlus, Users } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { usePatients } from '../../context/PatientContext'
import { patientApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Badge, Button, Card, ConfirmDialog, EmptyState, Modal, PageHeader, PasswordInput } from '../../components/ui'
import PatientForm from '../../components/PatientForm'
import { ageFrom, initials, patientName } from '../../utils/format'

export default function PatientProfile() {
  const { t } = useLang()
  const { patients, selected, select, loading, error, reload } = usePatients()
  const [form, setForm] = useState(null) // null | 'new' | patient
  const [removing, setRemoving] = useState(null)
  const [pwFor, setPwFor] = useState(null)
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ tone: '', text: '' })

  const saved = (res) => {
    setForm(null)
    setMsg({ tone: 'success', text: res.message })
    if (res.patient?._id) select(res.patient._id)
    reload()
  }

  const remove = async () => {
    setBusy(true)
    try {
      const res = await patientApi.deactivate(removing._id)
      setMsg({ tone: 'success', text: res.message })
      setRemoving(null)
      reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
      setRemoving(null)
    } finally {
      setBusy(false)
    }
  }

  const resetPassword = async () => {
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return setMsg({ tone: 'error', text: t('val.passwordRule') })
    setBusy(true)
    try {
      const res = await patientApi.setPassword(pwFor._id, pw)
      setMsg({ tone: 'success', text: res.message })
      setPwFor(null)
      setPw('')
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader icon={Users} title={t('nav.patients')} subtitle={t('cg.patientsSubtitle')} actions={<Button onClick={() => setForm('new')}><UserPlus className="h-5 w-5" aria-hidden="true" /> {t('cg.addPatient')}</Button>} />
      <Alert tone={msg.tone || 'info'} className="mb-4">{msg.text}</Alert>
      <Async loading={loading} error={error} onRetry={reload}>
        {patients.length === 0 ? (
          <EmptyState icon={Users} title={t('cg.noPatients')} text={t('cg.noPatientsText')} action={<Button onClick={() => setForm('new')}>{t('cg.addPatient')}</Button>} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {patients.map((p) => (
              <Card key={p._id} className={selected?._id === p._id ? 'ring-4 ring-brand-300' : ''}>
                <div className="flex items-start gap-4">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xl font-extrabold text-violet-800" aria-hidden="true">{initials(patientName(p))}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-xl font-extrabold">{patientName(p)}</h2>
                    <p className="text-slate-600">{p.user?.email}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {p.dateOfBirth && <Badge tone="slate">{t('pt.age', { n: ageFrom(p.dateOfBirth) })}</Badge>}
                      <Badge tone="teal">{p.preferredLanguage === 'hindi' ? 'हिन्दी' : 'English'}</Badge>
                      {selected?._id === p._id && <Badge tone="green">{t('cg.selected')}</Badge>}
                    </div>
                    {p.user?.phone && <a href={`tel:${p.user.phone}`} className="mt-2 inline-flex items-center gap-1 font-bold text-brand-700"><Phone className="h-4 w-4" aria-hidden="true" />{p.user.phone}</a>}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {selected?._id !== p._id && <Button size="sm" onClick={() => select(p._id)}>{t('cg.select')}</Button>}
                  <Button size="sm" variant="secondary" onClick={() => setForm(p)}><Pencil className="h-4 w-4" aria-hidden="true" /> {t('common.edit')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => setPwFor(p)}><KeyRound className="h-4 w-4" aria-hidden="true" /> {t('pt.resetPassword')}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setRemoving(p)}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t('pt.deactivate')}</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Async>

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form === 'new' ? t('cg.addPatient') : t('pt.editPatient')} wide>
        {form && <PatientForm patient={form === 'new' ? null : form} onSaved={saved} onCancel={() => setForm(null)} />}
      </Modal>
      <Modal open={Boolean(pwFor)} onClose={() => setPwFor(null)} title={t('pt.resetPassword')}>
        <div className="space-y-4">
          <PasswordInput label={t('pt.newPassword')} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} hint={t('val.passwordRule')} />
          <Button onClick={resetPassword} loading={busy}>{t('common.save')}</Button>
        </div>
      </Modal>
      <ConfirmDialog open={Boolean(removing)} danger loading={busy} title={t('pt.deactivate')} message={t('pt.deactivateText', { name: patientName(removing) })} onConfirm={remove} onClose={() => setRemoving(null)} />
    </>
  )
}
