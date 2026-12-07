import { useMemo, useState } from 'react'
import { Compass } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { timelineApi } from '../../services/endpoints'
import { Async, EmptyState, PageHeader } from '../../components/ui'
import { TimelineList } from '../../components/Timeline'
import { TIMELINE_CATEGORIES } from '../../utils/constants'

export default function LifeJourney() {
  const { t } = useLang()
  const { user } = useAuth()
  const [category, setCategory] = useState('all')
  // Returns life events plus approved memories that have an event date (oldest first).
  const { data, loading, error, reload } = useFetch(() => timelineApi.forPatient(user.patientId), [user.patientId])
  const items = data?.timeline || []
  const shown = useMemo(() => (category === 'all' ? items : items.filter((i) => i.category === category)), [items, category])
  const used = TIMELINE_CATEGORIES.filter((c) => items.some((i) => i.category === c))

  return (
    <>
      <PageHeader icon={Compass} title={t('nav.journey')} subtitle={t('journey.subtitle')} />
      <Async loading={loading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <EmptyState icon={Compass} title={t('journey.empty')} text={t('journey.emptyText')} />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t('common.filter')}>
              {['all', ...used].map((c) => (
                <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`min-h-11 rounded-full px-5 font-bold ${category === c ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>
                  {c === 'all' ? t('common.all') : t(`jcat.${c}`)}
                </button>
              ))}
            </div>
            <TimelineList items={shown} />
          </>
        )}
      </Async>
    </>
  )
}
