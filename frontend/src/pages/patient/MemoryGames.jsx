import { useState } from 'react'
import { Brain, CheckSquare, Gamepad2, Images, Puzzle, UserSearch } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { memoryApi } from '../../services/endpoints'
import { Async, Button, Card, PageHeader } from '../../components/ui'
import AiQuiz from '../../components/games/AiQuiz'
import PracticeGame from '../../components/games/PracticeGame'

const games = [
  { id: 'who', icon: UserSearch, ai: false },
  { id: 'event', icon: Images, ai: false },
  { id: 'pairs', icon: Puzzle, ai: false },
  { id: 'mc', icon: Brain, ai: true, type: 'multiple_choice' },
  { id: 'tf', icon: CheckSquare, ai: true, type: 'true_false' },
]

export default function MemoryGames() {
  const { t } = useLang()
  const { user } = useAuth()
  const [active, setActive] = useState(null)
  const [round, setRound] = useState(0)
  const { data, loading, error, reload } = useFetch(() => memoryApi.approvedForPatient(user.patientId), [user.patientId])

  const exit = () => setActive(null)
  const again = () => setRound((r) => r + 1)

  return (
    <>
      <PageHeader icon={Gamepad2} title={t('nav.games')} subtitle={active ? t(`game.${active.id}.title`) : t('game.subtitle')} />
      <Async loading={loading} error={error} onRetry={reload}>
        {active ? (
          <div key={`${active.id}-${round}`}>
            {active.ai ? (
              <AiQuiz type={active.type} patientId={user.patientId} onExit={exit} onAgain={again} />
            ) : (
              <PracticeGame kind={active.id} memories={data?.memories || []} onExit={exit} onAgain={again} />
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => (
              <Card key={g.id} className="flex flex-col">
                <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><g.icon className="h-8 w-8" aria-hidden="true" /></span>
                <h2 className="text-2xl font-extrabold">{t(`game.${g.id}.title`)}</h2>
                <p className="mt-1 flex-1 text-lg text-slate-700">{t(`game.${g.id}.text`)}</p>
                <Button size="lg" className="mt-4" onClick={() => setActive(g)}>{t('game.play')}</Button>
              </Card>
            ))}
          </div>
        )}
      </Async>
    </>
  )
}
