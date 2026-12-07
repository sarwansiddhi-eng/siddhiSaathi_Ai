import { Phone } from 'lucide-react'
import { useLang } from '../context/LanguageContext'

// People the patient can phone. Plain tel: links - the app itself never places calls.
export default function ContactList({ caregiver, contacts = [] }) {
  const { t } = useLang()
  const rows = [
    ...(caregiver?.phone ? [{ name: caregiver.name, relationship: t('role.caregiver'), phone: caregiver.phone }] : []),
    ...contacts,
  ]
  if (!rows.length) return <p className="text-slate-600">{t('em.noContacts')}</p>
  return (
    <ul className="space-y-3">
      {rows.map((c, i) => (
        <li key={`${c.phone}-${i}`} className="flex flex-col gap-2 rounded-2xl bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-lg font-extrabold">{c.name}</p>
            {c.relationship && <p className="text-slate-700">{c.relationship}</p>}
          </div>
          <a href={`tel:${c.phone}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand-700 px-5 text-lg font-bold text-white">
            <Phone className="h-5 w-5" aria-hidden="true" /> {c.phone}
          </a>
        </li>
      ))}
    </ul>
  )
}
