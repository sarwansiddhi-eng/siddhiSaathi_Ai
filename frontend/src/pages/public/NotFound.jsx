import { useLang } from '../../context/LanguageContext'
import { Button } from '../../components/ui'

export default function NotFound() {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-5xl font-extrabold text-brand-800">404</h1>
      <p className="mt-3 text-lg">{t('common.notFound')}</p>
      <div className="mt-6"><Button to="/">{t('nav.home')}</Button></div>
    </div>
  )
}
