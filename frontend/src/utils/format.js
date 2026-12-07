export const localeFor = (lang) => (lang === 'hi' ? 'hi-IN' : 'en-IN')

export function formatDate(value, lang, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(localeFor(lang), options)
}

export function formatDateTime(value, lang) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(localeFor(lang), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

// "HH:MM" (24h) -> localized 12h time
export function formatClock(hhmm, lang) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toLocaleTimeString(localeFor(lang), { hour: 'numeric', minute: '2-digit' })
}

export const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '')

export function ageFrom(dob) {
  if (!dob) return null
  const d = new Date(dob)
  if (Number.isNaN(d.getTime())) return null
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1
  return age
}

export const patientName = (p) => p?.user?.name || ''
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
export const minutes = (seconds = 0) => Math.round(seconds / 60)
