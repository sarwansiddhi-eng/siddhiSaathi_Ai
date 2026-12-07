import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

const variants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-soft',
  secondary: 'bg-white text-brand-800 border-2 border-brand-200 hover:bg-brand-50',
  soft: 'bg-brand-100 text-brand-800 hover:bg-brand-200',
  danger: 'bg-red-700 text-white hover:bg-red-800 shadow-soft',
  ghost: 'bg-transparent text-brand-800 hover:bg-brand-50',
}
const sizes = {
  sm: 'min-h-10 px-3 text-sm',
  md: 'min-h-12 px-5 text-base',
  lg: 'min-h-14 px-7 text-lg',
}

export default function Button({ variant = 'primary', size = 'md', loading = false, to, className = '', children, disabled, type = 'button', ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-2xl font-bold transition-colors disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
