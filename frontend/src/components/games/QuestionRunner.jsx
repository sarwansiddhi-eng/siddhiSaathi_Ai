import { useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, HeartHandshake } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { Button, Card, Input } from '../ui'

// Shows one question at a time.
// instant=true  -> the app knows the answer and gives gentle feedback immediately (practice games).
// instant=false -> answers are only known to the server (AI quiz); they are collected and submitted at the end.
export default function QuestionRunner({ questions, instant, onDone, busy = false }) {
  const { t } = useLang()
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [typed, setTyped] = useState('')
  const answers = useRef([])
  const q = questions[index]
  const last = index === questions.length - 1
  const locked = instant && picked !== null
  const isRecall = q.type === 'recall'
  const current = isRecall ? typed.trim() : picked

  const next = () => {
    answers.current = [...answers.current, { questionId: q.id, selectedAnswer: current || '', correct: instant ? current === q.correct : undefined }]
    if (last) return onDone(answers.current)
    setIndex(index + 1)
    setPicked(null)
    setTyped('')
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4">
        <div className="mb-1 flex justify-between text-base font-bold text-brand-800">
          <span>{t('game.questionOf', { n: index + 1, total: questions.length })}</span>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1} className="h-3 overflow-hidden rounded-full bg-brand-100">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
        </div>
      </div>

      <Card className="space-y-5">
        {q.image && <img src={q.image} alt={q.caption || ''} className="mx-auto max-h-72 rounded-2xl object-contain" />}
        <h2 className="text-2xl font-extrabold leading-snug sm:text-3xl">{q.question}</h2>
        {q.caption && <p className="text-lg text-slate-700">{q.caption}</p>}

        {isRecall ? (
          <Input label={t('game.yourAnswer')} value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={150} />
        ) : (
          <div className="grid gap-3" role="radiogroup" aria-label={q.question}>
            {q.options.map((opt) => {
              const isPicked = picked === opt
              const showRight = locked && opt === q.correct
              const showSoft = locked && isPicked && opt !== q.correct
              return (
                <button
                  key={opt}
                  role="radio"
                  aria-checked={isPicked}
                  disabled={locked}
                  onClick={() => setPicked(opt)}
                  className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 px-5 py-3 text-left text-xl font-bold transition-colors ${
                    showRight ? 'border-emerald-600 bg-emerald-50' : showSoft ? 'border-amber-500 bg-amber-50' : isPicked ? 'border-brand-600 bg-brand-50' : 'border-brand-200 bg-white hover:bg-brand-50'
                  }`}
                >
                  <span>{opt}</span>
                  {showRight && <CheckCircle2 className="h-6 w-6 text-emerald-700" aria-label={t('game.correct')} />}
                </button>
              )
            })}
          </div>
        )}

        {locked && (
          <p role="status" className={`flex items-center gap-2 rounded-2xl p-4 text-lg font-bold ${picked === q.correct ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
            <HeartHandshake className="h-6 w-6 shrink-0" aria-hidden="true" />
            {picked === q.correct ? t('game.great') : t('game.gentle', { answer: q.correct })}
          </p>
        )}

        <Button size="lg" className="w-full" onClick={next} loading={busy} disabled={instant ? !locked : false}>
          {last ? t('game.finish') : t('game.next')} <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
        {!instant && !current && <p className="text-center text-sm text-slate-600">{t('game.skipNote')}</p>}
      </Card>
    </div>
  )
}
