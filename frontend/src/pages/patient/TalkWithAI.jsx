import { useCallback, useEffect, useRef, useState } from 'react'
import { MessageCircle, Mic, MicOff, Phone, Send, Volume2, VolumeX } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { aiApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, PageHeader } from '../../components/ui'
import { speak, speechInputSupported, speechOutputSupported, stopSpeaking, useSpeechInput } from '../../hooks/useSpeech'

export default function TalkWithAI() {
  const { t, lang } = useLang()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [contact, setContact] = useState(null)
  const [autoSpeak, setAutoSpeak] = useState(false)
  const bottom = useRef(null)

  const onVoice = useCallback((spoken) => setText((cur) => `${cur} ${spoken}`.trim()), [])
  const mic = useSpeechInput(lang, onVoice)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])
  useEffect(() => stopSpeaking, [])

  const send = async (e) => {
    e?.preventDefault()
    const message = text.trim()
    if (!message || sending) return
    // The backend accepts at most 10 history messages of up to 1000 characters each.
    const history = messages.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    setMessages((m) => [...m, { role: 'user', content: message }])
    setText('')
    setError('')
    setSending(true)
    try {
      const res = await aiApi.chat({ message, language: lang === 'hi' ? 'hindi' : 'english', history })
      setMessages((m) => [...m, { role: 'assistant', content: res.reply }])
      setContact(res.suggestContactCaregiver ? res.caregiverContact || {} : null)
      if (autoSpeak) speak(res.reply, lang)
    } catch (err) {
      setError(errorMessage(err, t))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <PageHeader icon={MessageCircle} title={t('nav.talk')} subtitle={t('chat.subtitle')} />
      <div className="flex min-h-[55dvh] flex-col rounded-3xl border border-brand-100 bg-white shadow-soft">
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-live="polite">
          <div className="max-w-[85%] rounded-3xl rounded-bl-md bg-brand-50 p-4 text-lg">{t('chat.greeting')}</div>
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-line rounded-3xl p-4 text-lg ${m.role === 'user' ? 'rounded-br-md bg-brand-700 text-white' : 'rounded-bl-md bg-brand-50'}`}>
                {m.content}
                {m.role === 'assistant' && speechOutputSupported && (
                  <button onClick={() => speak(m.content, lang)} className="mt-2 flex min-h-10 items-center gap-2 rounded-xl px-2 text-base font-bold text-brand-800 hover:bg-white/60">
                    <Volume2 className="h-5 w-5" aria-hidden="true" /> {t('chat.listen')}
                  </button>
                )}
              </div>
            </div>
          ))}
          {sending && <div role="status" className="inline-block rounded-3xl bg-brand-50 p-4 text-lg font-bold text-brand-800">{t('chat.thinking')}</div>}
          <div ref={bottom} />
        </div>

        <div className="space-y-3 border-t border-brand-100 p-4">
          <Alert tone="error">{error}</Alert>
          {contact && (
            <Alert tone="warning">
              <p>{t('chat.contactCaregiver')}</p>
              {contact.phone && (
                <a href={`tel:${contact.phone}`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-900 px-4 font-bold text-white">
                  <Phone className="h-5 w-5" aria-hidden="true" /> {t('chat.call')} {contact.name || ''} {contact.phone}
                </a>
              )}
            </Alert>
          )}
          <form onSubmit={send} className="flex items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">{t('chat.placeholder')}</label>
            <textarea
              id="chat-input"
              rows={2}
              value={text}
              maxLength={1000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }}
              placeholder={t('chat.placeholder')}
              className="min-h-14 flex-1 resize-none rounded-2xl border-2 border-brand-200 px-4 py-3 text-lg focus:border-brand-600 focus:outline-none"
            />
            {speechInputSupported && (
              <button type="button" onClick={mic.listening ? mic.stop : mic.start} aria-pressed={mic.listening} aria-label={mic.listening ? t('chat.stopMic') : t('chat.startMic')} className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 ${mic.listening ? 'border-red-600 bg-red-50 text-red-700' : 'border-brand-200 text-brand-800'}`}>
                {mic.listening ? <MicOff className="h-6 w-6" aria-hidden="true" /> : <Mic className="h-6 w-6" aria-hidden="true" />}
              </button>
            )}
            <button type="submit" disabled={sending || !text.trim()} aria-label={t('chat.send')} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white disabled:opacity-50">
              <Send className="h-6 w-6" aria-hidden="true" />
            </button>
          </form>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <span>{t('chat.disclaimer')}</span>
            {speechOutputSupported && (
              <button onClick={() => { setAutoSpeak((a) => !a); stopSpeaking() }} aria-pressed={autoSpeak} className="flex min-h-10 items-center gap-1 font-bold text-brand-800">
                {autoSpeak ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />} {t('chat.autoSpeak')}
              </button>
            )}
          </div>
          {!speechInputSupported && <p className="text-sm text-slate-600">{t('chat.noVoice')}</p>}
        </div>
      </div>
    </div>
  )
}
