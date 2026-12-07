import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const KEY = 'ss_text_size'
const PrefsContext = createContext(null)
export const TEXT_SIZES = ['normal', 'large', 'xlarge']

export function PrefsProvider({ children }) {
  const [textSize, setTextSize] = useState(() => {
    const saved = localStorage.getItem(KEY)
    return TEXT_SIZES.includes(saved) ? saved : 'normal'
  })

  useEffect(() => {
    document.documentElement.dataset.text = textSize
    localStorage.setItem(KEY, textSize)
  }, [textSize])

  const value = useMemo(() => ({ textSize, setTextSize }), [textSize])
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export const usePrefs = () => useContext(PrefsContext)
