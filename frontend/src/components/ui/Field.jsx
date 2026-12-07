import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'

const base =
  'block w-full min-h-12 rounded-2xl border-2 bg-white px-4 py-2.5 text-base text-ink placeholder:text-slate-500 focus:border-brand-600 focus:outline-none'

function Wrapper({ id, label, error, hint, required, children }) {
  const { t } = useLang()
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-base font-bold text-ink">
          {label}
          {required && <span className="text-red-700" aria-label={t('common.required')}> *</span>}
        </label>
      )}
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-sm text-slate-600">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
    </div>
  )
}

const aria = (id, error, hint) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined,
})

export function Input({ label, error, hint, required, className = '', ...rest }) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, required }}>
      <input id={id} required={required} className={`${base} ${error ? 'border-red-600' : 'border-brand-200'} ${className}`} {...aria(id, error, hint)} {...rest} />
    </Wrapper>
  )
}

export function Textarea({ label, error, hint, required, rows = 4, ...rest }) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, required }}>
      <textarea id={id} rows={rows} required={required} className={`${base} ${error ? 'border-red-600' : 'border-brand-200'}`} {...aria(id, error, hint)} {...rest} />
    </Wrapper>
  )
}

export function Select({ label, error, hint, required, children, ...rest }) {
  const id = useId()
  return (
    <Wrapper {...{ id, label, error, hint, required }}>
      <select id={id} required={required} className={`${base} ${error ? 'border-red-600' : 'border-brand-200'}`} {...aria(id, error, hint)} {...rest}>
        {children}
      </select>
    </Wrapper>
  )
}

export function PasswordInput({ label, error, hint, required, ...rest }) {
  const id = useId()
  const [show, setShow] = useState(false)
  const { t } = useLang()
  return (
    <Wrapper {...{ id, label, error, hint, required }}>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} required={required} className={`${base} pr-14 ${error ? 'border-red-600' : 'border-brand-200'}`} {...aria(id, error, hint)} {...rest} />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t('auth.hidePassword') : t('auth.showPassword')}
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-slate-600 hover:bg-brand-50"
        >
          {show ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>
    </Wrapper>
  )
}
