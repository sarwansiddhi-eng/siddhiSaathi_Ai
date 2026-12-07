import { useState } from 'react'
import { LogOut, Settings } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import { usePrefs, TEXT_SIZES } from '../../context/PrefsContext'
import useFetch from '../../hooks/useFetch'
import { authApi, patientApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Async, Button, Card, Input, PageHeader } from '../../components/ui'
import ContactList from '../../components/ContactList'
import { ageFrom, formatDate } from '../../utils/format'

export default function PatientSettings() {
  const { t, lang, setLang } = useLang()
  const { user, setUser, logout } = useAuth()
  const { textSize, setTextSize } = usePrefs()
  const { data, loading, error, reload } = useFetch(() => patientApi.me(), [])
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ tone: '', text: '' })

  const saveProfile = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return setMsg({ tone: 'error', text: t('val.nameRequired') })
    setSaving(true)
    try {
      const res = await authApi.updateMe({ name: form.name.trim(), phone: form.phone.trim() })
      setUser((u) => ({ ...u, ...res.user }))
      setMsg({ tone: 'success', text: res.message })
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setSaving(false)
    }
  }

  const chooseLanguage = async (code) => {
    setLang(code)
    try {
      await patientApi.setMyLanguage(code === 'hi' ? 'hindi' : 'english')
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    }
  }

  const p = data?.patient
  return (
    <>
      <PageHeader icon={Settings} title={t('nav.settings')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-xl font-extrabold">{t('set.personal')}</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <Alert tone={msg.tone || 'info'}>{msg.text}</Alert>
            <Input label={t('auth.name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label={t('auth.phone')} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label={t('auth.email')} value={user.email} readOnly hint={t('set.emailLocked')} />
            <Button type="submit" loading={saving}>{t('common.save')}</Button>
          </form>
          <Async loading={loading} error={error} onRetry={reload}>
            {p && (
              <dl className="mt-5 space-y-1 border-t border-brand-100 pt-4 text-lg">
                {p.dateOfBirth && <div><dt className="inline font-bold">{t('pt.dob')}: </dt><dd className="inline">{formatDate(p.dateOfBirth, lang)} ({t('pt.age', { n: ageFrom(p.dateOfBirth) })})</dd></div>}
                {p.address && <div><dt className="inline font-bold">{t('pt.address')}: </dt><dd className="inline">{p.address}</dd></div>}
              </dl>
            )}
          </Async>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-xl font-extrabold">{t('lang.select')}</h2>
            <div className="grid grid-cols-2 gap-3">
              {[['en', 'English'], ['hi', 'हिन्दी']].map(([code, label]) => (
                <Button key={code} variant={lang === code ? 'primary' : 'secondary'} size="lg" aria-pressed={lang === code} onClick={() => chooseLanguage(code)}>{label}</Button>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-xl font-extrabold">{t('set.textSize')}</h2>
            <div className="grid grid-cols-3 gap-3">
              {TEXT_SIZES.map((s) => (
                <Button key={s} variant={textSize === s ? 'primary' : 'secondary'} aria-pressed={textSize === s} onClick={() => setTextSize(s)}>{t(`set.size.${s}`)}</Button>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 text-xl font-extrabold">{t('em.contacts')}</h2>
            <ContactList caregiver={p?.caregiver} contacts={p?.emergencyContacts || []} />
          </Card>
          <Button variant="secondary" size="lg" className="w-full" onClick={logout}><LogOut className="h-5 w-5" aria-hidden="true" /> {t('nav.logout')}</Button>
        </div>
      </div>
    </>
  )
}
