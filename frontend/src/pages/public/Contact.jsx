import { useState } from 'react'
import { Mail } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { Alert, Button, Card, Input, Textarea } from '../../components/ui'

// There is no "contact us" endpoint on the backend, so this opens the visitor's own email app.
const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL

export default function Contact() {
  const { t } = useLang()
  const [form, setForm] = useState({ name: '', message: '' })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const subject = encodeURIComponent(`SiddhiSaathi – ${form.name}`)
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${encodeURIComponent(form.message)}`
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-extrabold text-brand-800">{t('pub.contact')}</h1>
      <p className="mt-3 text-lg text-slate-700">{t('contact.intro')}</p>
      <Card className="mt-8">
        {CONTACT_EMAIL ? (
          <form onSubmit={submit} className="space-y-4">
            <Input label={t('contact.name')} value={form.name} onChange={set('name')} required />
            <Textarea label={t('contact.message')} value={form.message} onChange={set('message')} required />
            <Button type="submit"><Mail className="h-5 w-5" aria-hidden="true" /> {t('contact.send')}</Button>
            <p className="text-sm text-slate-600">{t('contact.mailNote')}</p>
          </form>
        ) : (
          <Alert tone="info">{t('contact.notConfigured')}</Alert>
        )}
      </Card>
    </div>
  )
}
