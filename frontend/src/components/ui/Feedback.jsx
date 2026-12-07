import { AlertTriangle, CheckCircle2, Info, Loader2, RefreshCw, XCircle } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import Button from './Button'

const tones = {
  info: ['bg-sky-50 border-sky-300 text-sky-900', Info],
  success: ['bg-emerald-50 border-emerald-300 text-emerald-900', CheckCircle2],
  warning: ['bg-amber-50 border-amber-300 text-amber-900', AlertTriangle],
  error: ['bg-red-50 border-red-300 text-red-900', XCircle],
}

// Icon + text, so status is never communicated by colour alone.
export function Alert({ tone = 'info', children, className = '' }) {
  if (!children) return null
  const [cls, Icon] = tones[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-base font-semibold ${cls} ${className}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}

export function Spinner({ label }) {
  const { t } = useLang()
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-3 py-12 text-brand-700">
      <Loader2 className="h-9 w-9 animate-spin" aria-hidden="true" />
      <span className="text-base font-semibold">{label || t('common.loading')}</span>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-brand-200 bg-white/60 px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-12 w-12 text-brand-400" aria-hidden="true" />}
      <h3 className="text-xl font-extrabold">{title}</h3>
      {text && <p className="mt-1 max-w-md text-slate-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  const { t } = useLang()
  return (
    <div className="space-y-3">
      <Alert tone="error">{message}</Alert>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> {t('common.retry')}
        </Button>
      )}
    </div>
  )
}

// Standard wrapper: shows spinner / error / children.
export function Async({ loading, error, onRetry, children }) {
  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  return children
}

const badgeTones = {
  green: 'bg-emerald-100 text-emerald-900',
  amber: 'bg-amber-100 text-amber-900',
  red: 'bg-red-100 text-red-900',
  violet: 'bg-violet-100 text-violet-900',
  slate: 'bg-slate-100 text-slate-800',
  teal: 'bg-brand-100 text-brand-800',
}
export function Badge({ tone = 'slate', icon: Icon, children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${badgeTones[tone]}`}>
      {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
      {children}
    </span>
  )
}
