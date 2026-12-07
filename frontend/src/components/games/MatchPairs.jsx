import { useMemo, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { Alert, Button } from '../ui'
import { buildPairs } from './photoGames'

export default function MatchPairs({ memories, onFinish }) {
  const { t } = useLang()
  const cards = useMemo(() => buildPairs(memories), [memories])
  const [selected, setSelected] = useState(null)
  const [matched, setMatched] = useState([])
  const [tries, setTries] = useState(0)
  const [message, setMessage] = useState('')
  const done = matched.length === cards.length / 2

  const choose = (card) => {
    if (matched.includes(card.pairId) || selected?.key === card.key) return
    if (!selected) return setSelected(card)
    if (selected.pairId === card.pairId && selected.kind !== card.kind) {
      setMatched((m) => [...m, card.pairId])
      setMessage(t('game.great'))
    } else {
      setMessage(t('game.tryAgain'))
    }
    setTries((n) => n + 1)
    setSelected(null)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" aria-hidden="true" />
        <h2 className="mt-3 text-3xl font-extrabold">{t('game.allMatched')}</h2>
        <p className="mt-1 text-lg text-slate-700">{t('game.triesUsed', { n: tries })}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button size="lg" onClick={() => onFinish(true)}>{t('game.playAgain')}</Button>
          <Button size="lg" variant="secondary" onClick={() => onFinish(false)}>{t('game.backToGames')}</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-4 text-lg font-bold">{t('game.matchHelp')}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => {
          const isMatched = matched.includes(c.pairId)
          const isSel = selected?.key === c.key
          return (
            <button
              key={c.key}
              onClick={() => choose(c)}
              disabled={isMatched}
              aria-pressed={isSel}
              className={`flex min-h-32 flex-col items-center justify-center overflow-hidden rounded-2xl border-4 bg-white p-2 text-center text-lg font-extrabold ${isMatched ? 'border-emerald-500 opacity-60' : isSel ? 'border-violet-600' : 'border-brand-200 hover:border-brand-400'}`}
            >
              {c.kind === 'photo' ? <img src={c.image} alt="" className="h-28 w-full rounded-xl object-cover" /> : c.label}
              {isMatched && <span className="sr-only">{t('game.correct')}</span>}
            </button>
          )
        })}
      </div>
      <div className="mt-4 min-h-14"><Alert tone="info">{message}</Alert></div>
    </div>
  )
}
