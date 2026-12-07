import { Calendar, Image as ImageIcon, Users } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { formatDate } from '../utils/format'
import { Badge } from './ui'

export function MemoryImage({ memory, className = 'h-52' }) {
  if (!memory.imageUrl) {
    return <div className={`flex w-full items-center justify-center bg-violet-50 text-violet-300 ${className}`} aria-hidden="true"><ImageIcon className="h-14 w-14" /></div>
  }
  return <img src={memory.imageUrl} alt={memory.title} loading="lazy" className={`w-full object-cover ${className}`} />
}

export function PeopleLine({ people = [] }) {
  if (!people.length) return null
  return (
    <p className="flex items-start gap-2 text-base text-slate-700">
      <Users className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
      <span>{people.map((p) => (p.relationship ? `${p.name} (${p.relationship})` : p.name)).join(', ')}</span>
    </p>
  )
}

// Large, friendly card used in the patient's Memory World.
export default function MemoryCard({ memory, onOpen }) {
  const { t, lang } = useLang()
  return (
    <button onClick={() => onOpen(memory)} className="fade-up flex w-full flex-col overflow-hidden rounded-3xl border border-brand-100 bg-white text-left shadow-soft transition-transform hover:-translate-y-0.5">
      <MemoryImage memory={memory} />
      <div className="space-y-2 p-5">
        <Badge tone="violet">{t(`cat.${memory.category}`)}</Badge>
        <h3 className="text-xl font-extrabold leading-snug">{memory.title}</h3>
        {memory.eventDate && <p className="flex items-center gap-2 text-slate-600"><Calendar className="h-4 w-4" aria-hidden="true" />{formatDate(memory.eventDate, lang)}</p>}
        <p className="line-clamp-2 text-slate-700">{memory.description}</p>
      </div>
    </button>
  )
}
