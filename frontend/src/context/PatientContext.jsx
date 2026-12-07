import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import useFetch from '../hooks/useFetch'
import { patientApi } from '../services/endpoints'
import { useAuth } from './AuthContext'

const KEY = 'ss_selected_patient'
const PatientContext = createContext(null)

// Caregiver only: the list of their patients and which one they are currently managing.
export function PatientProvider({ children }) {
  const { data, loading, error, reload } = useFetch(() => patientApi.list(), [])
  const [selectedId, setSelectedId] = useState(() => localStorage.getItem(KEY))
  const patients = data?.patients || []
  const selected = patients.find((p) => p._id === selectedId) || patients[0] || null

  const select = useCallback((id) => {
    localStorage.setItem(KEY, id)
    setSelectedId(id)
  }, [])

  const value = useMemo(
    () => ({ patients, selected, select, loading, error, reload }),
    // eslint-disable-next-line
    [data, selected?._id, loading, error, select, reload],
  )
  return <PatientContext.Provider value={value}>{children}</PatientContext.Provider>
}

export const usePatients = () => useContext(PatientContext)

// The patient whose data the current screen should show:
// a patient sees their own record, a caregiver sees the patient they selected.
export function useActivePatientId() {
  const { user } = useAuth()
  const ctx = useContext(PatientContext)
  return user?.role === 'patient' ? user.patientId : ctx?.selected?._id
}
