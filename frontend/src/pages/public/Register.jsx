import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { errorMessage } from '../../services/api'
import { Alert, Button, Input, PasswordInput } from '../../components/ui'
import AuthShell from './AuthShell'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Register() {
  const { t } = useLang()
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!form.name.trim()) next.name = t('val.nameRequired')
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('val.email')
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) next.password = t('val.passwordRule')
    if (form.confirm !== form.password) next.confirm = t('val.passwordMatch')
    setErrors(next)
    setServerError('')
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) })
      navigate('/caregiver', { replace: true })
    } catch (err) {
      setServerError(errorMessage(err, t))
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={<>{t('auth.haveAccount')} <Link to="/login" className="font-extrabold text-brand-700 underline">{t('auth.login')}</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Alert tone="error">{serverError}</Alert>
        <Input label={t('auth.name')} autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} required />
        <Input label={t('auth.email')} type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} error={errors.email} required />
        <Input label={t('auth.phone')} type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} hint={t('auth.phoneHint')} />
        <PasswordInput label={t('auth.password')} autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} hint={t('val.passwordRule')} required />
        <PasswordInput label={t('auth.confirmPassword')} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} required />
        <Button type="submit" size="lg" loading={loading} className="w-full">{t('auth.createAccount')}</Button>
      </form>
    </AuthShell>
  )
}
