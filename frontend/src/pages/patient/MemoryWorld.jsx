import { useMemo, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { memoryApi } from '../../services/endpoints'
import { Async, EmptyState, Modal, PageHeader } from '../../components/ui'
import MemoryCard, { MemoryImage, PeopleLine } from '../../components/MemoryCard'
import { MEMORY_CATEGORIES } from '../../utils/constants'
import { formatDate } from '../../utils/format'

export default function MemoryWorld() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const [category, setCategory] = useState('all')
  const [open, setOpen] = useState(null)
  // The backend only returns approved memories to a patient.
  const { data, loading, error, reload } = useFetch(() => memoryApi.approvedForPatient(user.patientId), [user.patientId])

  const memories = data?.memories || []
  const shown = useMemo(() => (category === 'all' ? memories : memories.filter((m) => m.category === category)), [memories, category])
  const used = MEMORY_CATEGORIES.filter((c) => memories.some((m) => m.category === c))

  return (
    <>
      <PageHeader icon={ImageIcon} title={t('nav.memoryWorld')} subtitle={t('memory.patientSubtitle')} />
      <Async loading={loading} error={error} onRetry={reload}>
        {memories.length === 0 ? (
          <EmptyState icon={ImageIcon} title={t('memory.emptyPatient')} text={t('memory.emptyPatientText')} />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label={t('common.filter')}>
              {['all', ...used].map((c) => (
                <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`min-h-11 rounded-full px-5 font-bold ${category === c ? 'bg-brand-700 text-white' : 'bg-white text-brand-800 ring-2 ring-brand-200'}`}>
                  {c === 'all' ? t('common.all') : t(`cat.${c}`)}
                </button>
              ))}
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((m) => <MemoryCard key={m._id} memory={m} onOpen={setOpen} />)}
            </div>
          </>
        )}
      </Async>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.title || ''} wide>
        {open && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl"><MemoryImage memory={open} className="max-h-96" /></div>
            {open.eventDate && <p className="text-lg font-bold text-brand-800">{formatDate(open.eventDate, lang)}</p>}
            <p className="whitespace-pre-line text-xl leading-relaxed">{open.description}</p>
            <PeopleLine people={open.people} />
          </div>
        )}
      </Modal>
    </>
  )
}
