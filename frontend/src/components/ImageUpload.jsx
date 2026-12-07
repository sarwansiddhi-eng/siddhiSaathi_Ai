import { useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import { uploadApi } from '../services/endpoints'
import { errorMessage } from '../services/api'
import { useLang } from '../context/LanguageContext'
import { Alert, Button } from './ui'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Uploads to POST /uploads/image right away and reports { imageUrl, imagePublicId } to the parent form.
export default function ImageUpload({ patientId, value, onChange }) {
  const { t } = useLang()
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    if (!TYPES.includes(file.type)) return setError(t('upload.type'))
    if (file.size > MAX_BYTES) return setError(t('upload.size'))
    setBusy(true)
    try {
      const res = await uploadApi.image(file, patientId)
      onChange({ imageUrl: res.image.url, imagePublicId: res.image.publicId })
    } catch (err) {
      setError(errorMessage(err, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-base font-bold">{t('memory.photo')}</span>
      {value?.imageUrl ? (
        <div className="relative inline-block">
          <img src={value.imageUrl} alt={t('memory.photoPreview')} className="max-h-56 rounded-2xl border-2 border-brand-100 object-cover" />
          <button type="button" onClick={() => onChange({ imageUrl: '', imagePublicId: '' })} aria-label={t('memory.removePhoto')} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <Button variant="secondary" loading={busy} onClick={() => input.current?.click()}>
          <Camera className="h-5 w-5" aria-hidden="true" /> {t('memory.addPhoto')}
        </Button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      <p className="mt-1 text-sm text-slate-600">{t('upload.hint')}</p>
      <Alert tone="error" className="mt-2">{error}</Alert>
    </div>
  )
}
