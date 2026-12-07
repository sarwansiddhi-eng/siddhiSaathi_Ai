import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, homeFor } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { errorMessage } from '../../services/api'
import { Alert, Button, Input, PasswordInput } from '../../components/ui'
import AuthShell from './AuthShell'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { t } = useLang()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [as, setAs] = useState('caregiver')
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const next = {}
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('val.email')
    if (!form.password) next.password = t('val.passwordRequired')
    setErrors(next)
    setServerError('')
    if (Object.keys(next).length) return

    setLoading(true)
    try {
      const user = await login(form.email.trim(), form.password)
      const home = homeFor(user.role)
      const from = location.state?.from
      navigate(from && from.startsWith(home) ? from : home, { replace: true })
    } catch (err) {
      setServerError(errorMessage(err, t))
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={as === 'caregiver' ? <>{t('auth.noAccount')} <Link to="/register" className="font-extrabold text-brand-700 underline">{t('auth.register')}</Link></> : <span className="text-slate-600">{t('auth.patientNote')}</span>}
    >
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-brand-50 p-1" role="group" aria-label={t('auth.iAm')}>
        {['caregiver', 'patient'].map((r) => (
          <button key={r} type="button" onClick={() => setAs(r)} aria-pressed={as === r} className={`min-h-11 rounded-xl font-bold ${as === r ? 'bg-brand-700 text-white' : 'text-brand-800'}`}>
            {t(`role.${r}`)}
          </button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Alert tone="error">{serverError}</Alert>
        <Input label={t('auth.email')} type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} error={errors.email} required />
        <PasswordInput label={t('auth.password')} autoComplete="current-password" value={form.password} onChange={set('password')} error={errors.password} required />
        <Button type="submit" size="lg" loading={loading} className="w-full">{t('auth.login')}</Button>
        <p className="text-center"><Link to="/forgot-password" className="font-bold text-brand-700 underline">{t('auth.forgot')}</Link></p>
      </form>
    </AuthShell>
  )
}
