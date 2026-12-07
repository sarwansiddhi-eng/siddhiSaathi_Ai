import { Globe } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'

export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useLang()
  return (
    <div className={`inline-flex items-center gap-1 rounded-2xl border-2 border-brand-200 bg-white p-1 ${className}`} role="group" aria-label={t('lang.select')}>
      <Globe className="ml-2 h-4 w-4 text-brand-700" aria-hidden="true" />
      {[['en', 'English'], ['hi', 'हिन्दी']].map(([code, label]) => (
        <button
          key={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`min-h-9 rounded-xl px-3 text-sm font-bold ${lang === code ? 'bg-brand-700 text-white' : 'text-brand-800 hover:bg-brand-50'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
