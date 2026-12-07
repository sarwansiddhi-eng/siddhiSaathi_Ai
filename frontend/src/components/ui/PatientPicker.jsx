import { Link } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { usePatients } from '../../context/PatientContext'
import { useLang } from '../../context/LanguageContext'
import { patientName } from '../../utils/format'
import { Select } from './Field'
import { EmptyState, Spinner } from './Feedback'
import Button from './Button'

// Caregiver pages show this at the top so they always know which patient they are managing.
export default function PatientPicker() {
  const { patients, selected, select, loading } = usePatients()
  const { t } = useLang()
  if (loading) return null
  if (patients.length < 2) return null
  return (
    <div className="mb-5 max-w-sm">
      <Select label={t('cg.managing')} value={selected?._id || ''} onChange={(e) => select(e.target.value)}>
        {patients.map((p) => <option key={p._id} value={p._id}>{patientName(p)}</option>)}
      </Select>
    </div>
  )
}

// Wrap caregiver pages: handles "loading patients" and "no patients yet".
export function RequirePatient({ children }) {
  const { selected, loading, error, reload } = usePatients()
  const { t } = useLang()
  if (loading) return <Spinner />
  if (error) return <div className="space-y-3"><p role="alert" className="font-bold text-red-700">{error}</p><Button variant="secondary" onClick={reload}>{t('common.retry')}</Button></div>
  if (!selected) {
    return (
      <EmptyState
        icon={UserPlus}
        title={t('cg.noPatients')}
        text={t('cg.noPatientsText')}
        action={<Link to="/caregiver/patients" className="inline-flex min-h-12 items-center rounded-2xl bg-brand-700 px-5 font-bold text-white">{t('cg.addPatient')}</Link>}
      />
    )
  }
  return (<><PatientPicker />{children}</>)
}
