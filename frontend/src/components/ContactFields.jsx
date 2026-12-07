import { Plus, Trash2 } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { Button, Input } from './ui'

export const PHONE_RE = /^[+\d][\d\s-]{6,19}$/

// Editable list of emergency contacts: [{ name, relationship, phone }].
export default function ContactFields({ value, onChange, errors = {} }) {
  const { t } = useLang()
  const update = (i, key, v) => onChange(value.map((c, idx) => (idx === i ? { ...c, [key]: v } : c)))
  return (
    <div className="space-y-4">
      {value.map((c, i) => (
        <div key={i} className="space-y-3 rounded-2xl border-2 border-brand-100 p-4">
          <Input label={t('auth.name')} value={c.name} onChange={(e) => update(i, 'name', e.target.value)} error={errors[i]?.name} maxLength={100} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={t('pt.relationship')} value={c.relationship} onChange={(e) => update(i, 'relationship', e.target.value)} maxLength={100} />
            <Input label={t('auth.phone')} type="tel" inputMode="tel" value={c.phone} onChange={(e) => update(i, 'phone', e.target.value)} error={errors[i]?.phone} />
          </div>
          <Button variant="ghost" size="sm" onClick={() => onChange(value.filter((_, idx) => idx !== i))}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t('common.remove')}</Button>
        </div>
      ))}
      {value.length < 10 && (
        <Button variant="secondary" onClick={() => onChange([...value, { name: '', relationship: '', phone: '' }])}><Plus className="h-5 w-5" aria-hidden="true" /> {t('cg.addContact')}</Button>
      )}
    </div>
  )
}

// Returns per-row errors (empty object when valid).
export function validateContacts(list, t) {
  const errors = {}
  list.forEach((c, i) => {
    const row = {}
    if (!c.name.trim()) row.name = t('val.nameRequired')
    if (!PHONE_RE.test(c.phone.trim())) row.phone = t('val.phone')
    if (Object.keys(row).length) errors[i] = row
  })
  return errors
}

export const cleanContacts = (list) => list.map((c) => ({ name: c.name.trim(), relationship: c.relationship.trim(), phone: c.phone.trim() }))
