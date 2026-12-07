import { Check, Undo2 } from 'lucide-react'
import { useLang } from '../context/LanguageContext'
import { formatClock } from '../utils/format'
import { iconForReminder } from '../utils/constants'
import { Badge, Button } from './ui'

// One reminder row. `onToggle` (optional) lets the patient mark it done / not done.
export default function ReminderItem({ reminder, onToggle, busy }) {
  const { t, lang } = useLang()
  const Icon = iconForReminder(reminder.type)
  const done = reminder.completedToday ?? reminder.isCompleted
  return (
    <li className={`flex flex-col gap-3 rounded-2xl border-2 p-4 sm:flex-row sm:items-center ${done ? 'border-emerald-200 bg-emerald-50' : reminder.dueNow ? 'border-amber-400 bg-amber-50' : 'border-brand-100 bg-white'}`}>
      <div className="flex flex-1 items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700"><Icon className="h-6 w-6" aria-hidden="true" /></span>
        <div className="min-w-0">
          <p className="text-lg font-extrabold leading-snug">{reminder.title}</p>
          <p className="text-slate-700">{formatClock(reminder.reminderTime, lang)} · {t(`rtype.${reminder.type}`)}</p>
          {reminder.description && <p className="text-slate-700">{reminder.description}</p>}
          <div className="mt-1 flex flex-wrap gap-2">
            {done && <Badge tone="green" icon={Check}>{t('rem.done')}</Badge>}
            {!done && reminder.dueNow && <Badge tone="amber">{t('rem.dueNow')}</Badge>}
          </div>
        </div>
      </div>
      {onToggle && (
        <Button variant={done ? 'secondary' : 'primary'} onClick={() => onToggle(reminder)} loading={busy} className="sm:min-w-44">
          {done ? <><Undo2 className="h-5 w-5" aria-hidden="true" /> {t('rem.undo')}</> : <><Check className="h-5 w-5" aria-hidden="true" /> {t('rem.markDone')}</>}
        </Button>
      )}
    </li>
  )
}
