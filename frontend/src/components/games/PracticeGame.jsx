import { useMemo, useState } from 'react'
import { useLang } from '../../context/LanguageContext'
import { Alert, Button } from '../ui'
import QuestionRunner from './QuestionRunner'
import GameResult from './GameResult'
import MatchPairs from './MatchPairs'
import { buildRememberEvent, buildWhoIsThis } from './photoGames'

// Practice games built from approved memories. They run in the browser, so scores are NOT saved to the backend.
export default function PracticeGame({ kind, memories, onExit, onAgain }) {
  const { t } = useLang()
  const [result, setResult] = useState(null)
  const questions = useMemo(() => {
    if (kind === 'who') return buildWhoIsThis(memories, t)
    if (kind === 'event') return buildRememberEvent(memories, t)
    return []
    // eslint-disable-next-line
  }, [kind, memories])

  if (kind === 'pairs') {
    if (memories.filter((m) => m.imageUrl && m.title).length < 2) return <NotEnough msg={t('game.needPhotos')} onExit={onExit} />
    return <MatchPairs memories={memories} onFinish={(again) => (again ? onAgain() : onExit())} />
  }
  if (!questions.length) return <NotEnough msg={kind === 'who' ? t('game.needPeople') : t('game.needMemories')} onExit={onExit} />
  if (result) {
    const correct = result.filter((a) => a.correct).length
    const pct = Math.round((correct / result.length) * 100)
    return <GameResult correct={correct} total={result.length} message={t(pct >= 80 ? 'game.fb.high' : pct >= 50 ? 'game.fb.mid' : 'game.fb.low')} onAgain={onAgain} onExit={onExit} />
  }
  return <QuestionRunner questions={questions} instant onDone={setResult} />
}

function NotEnough({ msg, onExit }) {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Alert tone="info">{msg}</Alert>
      <Button variant="secondary" onClick={onExit}>{t('game.backToGames')}</Button>
    </div>
  )
}
