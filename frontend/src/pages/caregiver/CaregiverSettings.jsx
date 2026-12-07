import { useState } from 'react'
import { LogOut, Settings, Users } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { usePatients } from '../../context/PatientContext'
import { usePrefs, TEXT_SIZES } from '../../context/PrefsContext'
import { authApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Button, Card, Input, PageHeader, PasswordInput } from '../../components/ui'
import EmergencyContacts from './EmergencyContacts'

export default function CaregiverSettings() {
  const { t, lang, setLang } = useLang()
  const { user, setUser, logout, refreshToken } = useAuth()
  const { textSize, setTextSize } = usePrefs()
  const { selected } = usePatients()
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [pMsg, setPMsg] = useState({ tone: '', text: '' })
  const [wMsg, setWMsg] = useState({ tone: '', text: '' })
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)

  const saveProfile = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setPMsg({ tone: 'error', text: t('val.nameRequired') })
    setSaving(true)
    try {
      const res = await authApi.updateMe({ name: form.name.trim(), phone: form.phone.trim() })
      setUser((u) => ({ ...u, ...res.user }))
      setPMsg({ tone: 'success', text: res.message })
    } catch (err) {
      setPMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    if (!pw.currentPassword) return setWMsg({ tone: 'error', text: t('val.passwordRequired') })
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) return setWMsg({ tone: 'error', text: t('val.passwordRule') })
    if (pw.newPassword !== pw.confirm) return setWMsg({ tone: 'error', text: t('val.passwordMatch') })
    setChanging(true)
    try {
      const res = await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      refreshToken(res.token) // the backend invalidates older tokens, so keep the fresh one
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      setWMsg({ tone: 'success', text: res.message })
    } catch (err) {
      setWMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setChanging(false)
    }
  }

  return (
    <>
      <PageHeader icon={Settings} title={t('nav.settings')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-xl font-extrabold">{t('set.profile')}</h2>
            <form onSubmit={saveProfile} className="space-y-4">
              <Alert tone={pMsg.tone || 'info'}>{pMsg.text}</Alert>
              <Input label={t('auth.name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <Input label={t('auth.phone')} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input label={t('auth.email')} value={user.email} readOnly hint={t('set.emailLocked')} />
              <Button type="submit" loading={saving}>{t('common.save')}</Button>
            </form>
          </Card>
          <Card>
            <h2 className="mb-4 text-xl font-extrabold">{t('set.changePassword')}</h2>
            <form onSubmit={changePassword} className="space-y-4">
              <Alert tone={wMsg.tone || 'info'}>{wMsg.text}</Alert>
              <PasswordInput label={t('set.currentPassword')} autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
              <PasswordInput label={t('pt.newPassword')} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} hint={t('val.passwordRule')} />
              <PasswordInput label={t('auth.confirmPassword')} autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
              <Button type="submit" loading={changing}>{t('set.changePassword')}</Button>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-xl font-extrabold">{t('lang.select')}</h2>
            <div className="grid grid-cols-2 gap-3">
              {[['en', 'English'], ['hi', 'हिन्दी']].map(([code, label]) => <Button key={code} variant={lang === code ? 'primary' : 'secondary'} aria-pressed={lang === code} onClick={() => setLang(code)}>{label}</Button>)}
            </div>
            <h2 className="mb-3 mt-5 text-xl font-extrabold">{t('set.textSize')}</h2>
            <div className="grid grid-cols-3 gap-3">
              {TEXT_SIZES.map((s) => <Button key={s} variant={textSize === s ? 'primary' : 'secondary'} aria-pressed={textSize === s} onClick={() => setTextSize(s)}>{t(`set.size.${s}`)}</Button>)}
            </div>
          </Card>
          <Card>
            <h2 className="mb-2 text-xl font-extrabold">{t('nav.patients')}</h2>
            <p className="mb-3 text-slate-600">{t('cg.patientsSubtitle')}</p>
            <Button to="/caregiver/patients" variant="secondary"><Users className="h-5 w-5" aria-hidden="true" /> {t('cg.managePatients')}</Button>
          </Card>
          {selected && <EmergencyContacts />}
          <Button variant="secondary" size="lg" className="w-full" onClick={logout}><LogOut className="h-5 w-5" aria-hidden="true" /> {t('nav.logout')}</Button>
        </div>
      </div>
    </>
  )
}
