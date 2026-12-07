import { CheckCircle2, Info, Star } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import { Button, Card } from '../ui'

export default function GameResult({ correct, total, message, review, tracked, onAgain, onExit }) {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <Card className="space-y-3">
        <Star className="mx-auto h-14 w-14 text-amber-500" aria-hidden="true" />
        <h2 className="text-3xl font-extrabold">{t('game.score', { correct, total })}</h2>
        {message && <p className="text-xl font-bold text-brand-800">{message}</p>}
        <p className="text-sm text-slate-600">{tracked ? t('game.saved') : t('game.notSaved')}</p>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
          <Button size="lg" onClick={onAgain}>{t('game.playAgain')}</Button>
          <Button size="lg" variant="secondary" onClick={onExit}>{t('game.backToGames')}</Button>
        </div>
      </Card>
      {review?.length > 0 && (
        <Card className="text-left">
          <h3 className="mb-3 text-xl font-extrabold">{t('game.review')}</h3>
          <ul className="space-y-3">
            {review.map((r) => (
              <li key={r.questionId} className="flex gap-3">
                {r.isCorrect ? <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-emerald-700" aria-label={t('game.correct')} /> : <Info className="mt-1 h-5 w-5 shrink-0 text-amber-700" aria-label={t('game.review')} />}
                <div>
                  <p className="font-bold">{r.question}</p>
                  <p className="text-slate-700">{r.isCorrect ? r.selectedAnswer : t('game.answerWas', { answer: r.correctAnswer })}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
