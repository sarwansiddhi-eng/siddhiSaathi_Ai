import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import Button from './Button'

// Bottom sheet on phones, centred dialog on larger screens. Esc closes; focus moves into the dialog.
export default function Modal({ open, onClose, title, children, wide = false }) {
  const { t } = useLang()
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fade-up flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-brand-100 px-5 py-4">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button onClick={onClose} aria-label={t('common.close')} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-brand-50">
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel, danger = false, loading = false, onConfirm, onClose }) {
  const { t } = useLang()
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-lg">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={loading}>{t('common.cancel')}</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel || t('common.confirm')}</Button>
      </div>
    </Modal>
  )
}
