import { useCallback, useEffect, useRef, useState } from 'react'

// Thin wrappers over the browser Web Speech APIs. Both degrade gracefully when unsupported.
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export const speechInputSupported = Boolean(Recognition)
export const speechOutputSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

export function useSpeechInput(langCode, onText) {
  const [listening, setListening] = useState(false)
  const ref = useRef(null)

  const stop = useCallback(() => ref.current?.stop(), [])
  const start = useCallback(() => {
    if (!Recognition) return
    const rec = new Recognition()
    rec.lang = langCode === 'hi' ? 'hi-IN' : 'en-IN'
    rec.interimResults = false
    rec.onresult = (e) => onText(e.results[0][0].transcript)
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    ref.current = rec
    setListening(true)
    rec.start()
  }, [langCode, onText])

  useEffect(() => () => ref.current?.abort?.(), [])
  return { listening, start, stop }
}

export function speak(text, langCode) {
  if (!speechOutputSupported) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = langCode === 'hi' ? 'hi-IN' : 'en-IN'
  u.rate = 0.9
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (speechOutputSupported) window.speechSynthesis.cancel()
}
