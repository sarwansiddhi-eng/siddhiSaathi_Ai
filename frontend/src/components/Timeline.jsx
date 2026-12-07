import { useLang } from '../context/LanguageContext'
import { Badge } from './ui'
import { PeopleLine } from './MemoryCard'
import { formatDate } from '../utils/format'

// Vertical timeline: a single line on the left, cards to the right. Works from 320px up.
export function TimelineList({ items, renderActions }) {
  const { t, lang } = useLang()
  return (
    <ol className="relative ml-4 space-y-6 border-l-4 border-brand-200 pl-6 sm:ml-6 sm:pl-8">
      {items.map((item) => (
        <li key={`${item.source}-${item.id}`} className="fade-up relative">
          <span className="absolute -left-[2.2rem] top-5 h-5 w-5 rounded-full border-4 border-white bg-brand-600 sm:-left-[2.7rem]" aria-hidden="true" />
          <article className="overflow-hidden rounded-3xl border border-brand-100 bg-white shadow-soft">
            {item.imageUrl && <img src={item.imageUrl} alt={item.title} loading="lazy" className="max-h-72 w-full object-cover" />}
            <div className="space-y-2 p-5">
              <p className="text-lg font-extrabold text-brand-700">{formatDate(item.eventDate, lang)}</p>
              <h3 className="text-xl font-extrabold">{item.title}</h3>
              <Badge tone="violet">{t(`jcat.${item.category}`)}</Badge>
              {item.description && <p className="text-lg text-slate-700">{item.description}</p>}
              <PeopleLine people={item.people} />
              {renderActions?.(item)}
            </div>
          </article>
        </li>
      ))}
    </ol>
  )
}
