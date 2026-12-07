import { useLang } from '../context/LanguageContext'
import { formatDate } from '../utils/format'

// Simple accessible bar chart: each bar is labelled with its value, so colour is never the only cue.
export default function BarChart({ rows, valueKey, label }) {
  const { lang } = useLang()
  const max = Math.max(1, ...rows.map((r) => r[valueKey]))
  return (
    <figure>
      <figcaption className="mb-3 font-bold">{label}</figcaption>
      <div className="flex h-44 items-end gap-2 overflow-x-auto pb-1" role="list">
        {rows.map((r) => (
          <div key={r.date} role="listitem" className="flex h-full min-w-12 flex-1 flex-col items-center justify-end gap-1">
            <span className="text-sm font-extrabold">{r[valueKey]}</span>
            <div className="w-full max-w-14 rounded-t-xl bg-brand-500" style={{ height: `${Math.max(4, (r[valueKey] / max) * 100)}%` }} />
            <span className="text-xs text-slate-600">{formatDate(r.date, lang, { day: 'numeric', month: 'short' })}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}
