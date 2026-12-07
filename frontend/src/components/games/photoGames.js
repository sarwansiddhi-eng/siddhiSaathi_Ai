import { shuffle } from '../../utils/constants'

const ROUNDS = 5

// Practice questions built ONLY from the patient's approved memories - nothing is invented.
export function buildWhoIsThis(memories, t) {
  const withPeople = memories.filter((m) => m.imageUrl && m.people?.some((p) => p.name))
  const allNames = [...new Set(memories.flatMap((m) => (m.people || []).map((p) => p.name).filter(Boolean)))]
  const questions = shuffle(withPeople).flatMap((m) => {
    const inMemory = m.people.map((p) => p.name).filter(Boolean)
    const others = allNames.filter((n) => !inMemory.includes(n))
    if (others.length < 1) return []
    const correct = shuffle(inMemory)[0]
    return [{ id: m._id, question: t('game.whoQ'), caption: m.title, image: m.imageUrl, correct, options: shuffle([correct, ...shuffle(others).slice(0, 3)]) }]
  })
  return questions.slice(0, ROUNDS)
}

export function buildRememberEvent(memories, t) {
  if (memories.length < 2) return []
  return shuffle(memories).slice(0, ROUNDS).map((m) => {
    const others = memories.filter((o) => o._id !== m._id).map((o) => o.title)
    return {
      id: m._id,
      question: t('game.eventQ'),
      image: m.imageUrl,
      caption: m.imageUrl ? '' : (m.description || '').slice(0, 160),
      correct: m.title,
      options: shuffle([m.title, ...shuffle([...new Set(others)].filter((x) => x !== m.title)).slice(0, 3)]),
    }
  }).filter((q) => q.options.length >= 2)
}

export function buildPairs(memories) {
  const usable = shuffle(memories.filter((m) => m.imageUrl && m.title)).slice(0, 4)
  const cards = usable.flatMap((m) => [
    { key: `${m._id}-p`, pairId: m._id, kind: 'photo', image: m.imageUrl, label: m.title },
    { key: `${m._id}-t`, pairId: m._id, kind: 'text', label: m.title },
  ])
  return shuffle(cards)
}
