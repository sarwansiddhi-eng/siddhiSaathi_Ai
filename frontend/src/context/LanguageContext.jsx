import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import en from '../i18n/en'
import hi from '../i18n/hi'

const dictionaries = { en, hi }
const STORAGE_KEY = 'ss_lang'
const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => (localStorage.getItem(STORAGE_KEY) === 'hi' ? 'hi' : 'en'))

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next) => {
    localStorage.setItem(STORAGE_KEY, next)
    setLangState(next)
  }, [])

  // t('key', { name: 'Asha' }) -> replaces {name}. Falls back to English, then to the key itself.
  const t = useCallback(
    (key, vars) => {
      const text = dictionaries[lang][key] ?? dictionaries.en[key] ?? key
      if (!vars) return text
      return text.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? ''))
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export const useLang = () => useContext(LanguageContext)
