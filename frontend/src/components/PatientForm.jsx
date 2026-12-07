import { useState } from 'react'
import { useLang } from '../context/LanguageContext'
import { patientApi } from '../services/endpoints'
import { errorMessage } from '../services/api'
import { Alert, Button, Input, PasswordInput, Select, Textarea } from './ui'
import ContactFields, { cleanContacts, validateContacts } from './ContactFields'
import { GENDERS } from '../utils/constants'
import { toInputDate } from '../utils/format'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Create (no `patient`) or edit (`patient` given) form. Creating also creates the patient's login.
export default function PatientForm({ patient, onSaved, onCancel }) {
  const { t } = useLang()
  const editing = Boolean(patient)
  const [f, setF] = useState({
    name: patient?.user?.name || '', email: patient?.user?.email || '', password: '', phone: patient?.user?.phone || '',
    dateOfBirth: toInputDate(patient?.dateOfBirth), gender: patient?.gender || 'prefer_not_to_say', preferredLanguage: patient?.preferredLanguage || 'hindi',
    address: patient?.address || '', medicalNotes: patient?.medicalNotes || '', interests: (patient?.interests || []).join(', '),
  })
  const [contacts, setContacts] = useState((patient?.emergencyContacts || []).map((c) => ({ name: c.name || '', relationship: c.relationship || '', phone: c.phone || '' })))
  const [errors, setErrors] = useState({})
  const [contactErrors, setContactErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!f.name.trim()) next.name = t('val.nameRequired')
    if (!editing && !EMAIL_RE.test(f.email.trim())) next.email = t('val.email')
    if (!editing && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))) next.password = t('val.passwordRule')
    const cErr = validateContacts(contacts, t)
    setErrors(next)
    setContactErrors(cErr)
    setServerError('')
    if (Object.keys(next).length || Object.keys(cErr).length) return

    const body = {
      name: f.name.trim(),
      gender: f.gender,
      preferredLanguage: f.preferredLanguage,
      address: f.address.trim(),
      medicalNotes: f.medicalNotes.trim(),
      interests: f.interests.split(',').map((s) => s.trim()).filter(Boolean),
      emergencyContacts: cleanContacts(contacts),
      ...(f.phone.trim() ? { phone: f.phone.trim() } : {}),
      ...(f.dateOfBirth ? { dateOfBirth: f.dateOfBirth } : {}),
    }
    setSaving(true)
    try {
      const res = editing ? await patientApi.update(patient._id, body) : await patientApi.create({ ...body, email: f.email.trim(), password: f.password })
      onSaved(res)
    } catch (err) {
      setServerError(errorMessage(err, t))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Alert tone="error">{serverError}</Alert>
      <Input label={t('auth.name')} value={f.name} onChange={set('name')} error={errors.name} required />
      {!editing && (
        <>
          <Input label={t('auth.email')} type="email" value={f.email} onChange={set('email')} error={errors.email} hint={t('pt.loginNote')} required />
          <PasswordInput label={t('pt.setPassword')} autoComplete="new-password" value={f.password} onChange={set('password')} error={errors.password} hint={t('val.passwordRule')} required />
        </>
      )}
      <Input label={t('auth.phone')} type="tel" value={f.phone} onChange={set('phone')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={t('pt.dob')} type="date" max={new Date().toISOString().slice(0, 10)} value={f.dateOfBirth} onChange={set('dateOfBirth')} />
        <Select label={t('pt.gender')} value={f.gender} onChange={set('gender')}>
          {GENDERS.map((g) => <option key={g} value={g}>{t(`gender.${g}`)}</option>)}
        </Select>
      </div>
      <Select label={t('lang.select')} value={f.preferredLanguage} onChange={set('preferredLanguage')}>
        <option value="hindi">हिन्दी</option>
        <option value="english">English</option>
      </Select>
      <Input label={t('pt.address')} value={f.address} onChange={set('address')} maxLength={500} />
      <Input label={t('pt.interests')} value={f.interests} onChange={set('interests')} hint={t('pt.interestsHint')} />
      <Textarea label={t('pt.notes')} value={f.medicalNotes} onChange={set('medicalNotes')} hint={t('pt.notesHint')} maxLength={2000} />
      <div>
        <h3 className="mb-2 text-lg font-extrabold">{t('cg.emergencyContacts')}</h3>
        <ContactFields value={contacts} onChange={setContacts} errors={contactErrors} />
      </div>
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button type="submit" loading={saving}>{t('common.save')}</Button>
      </div>
    </form>
  )
}
