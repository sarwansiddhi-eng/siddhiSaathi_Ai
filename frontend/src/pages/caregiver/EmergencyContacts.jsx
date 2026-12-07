import { useEffect, useState } from 'react'
import { useLang } from '../../context/LanguageContext'
import { usePatients } from '../../context/PatientContext'
import { patientApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Button, Card } from '../../components/ui'
import ContactFields, { cleanContacts, validateContacts } from '../../components/ContactFields'
import { patientName } from '../../utils/format'

// Edits the selected patient's emergency contacts (PUT /patients/:id { emergencyContacts }).
export default function EmergencyContacts() {
  const { t } = useLang()
  const { selected, reload } = usePatients()
  const [list, setList] = useState([])
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ tone: '', text: '' })

  useEffect(() => {
    setList((selected?.emergencyContacts || []).map((c) => ({ name: c.name || '', relationship: c.relationship || '', phone: c.phone || '' })))
    setMsg({ tone: '', text: '' })
  }, [selected?._id]) // eslint-disable-line

  const save = async () => {
    const found = validateContacts(list, t)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      const res = await patientApi.update(selected._id, { emergencyContacts: cleanContacts(list) })
      setMsg({ tone: 'success', text: res.message })
      reload()
    } catch (err) {
      setMsg({ tone: 'error', text: errorMessage(err, t) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <h2 className="text-xl font-extrabold">{t('cg.emergencyContacts')}</h2>
      <p className="mb-4 text-slate-600">{t('cg.emergencyContactsFor', { name: patientName(selected) })}</p>
      <div className="space-y-4">
        <ContactFields value={list} onChange={setList} errors={errors} />
        <Alert tone={msg.tone || 'info'}>{msg.text}</Alert>
        <Button onClick={save} loading={saving}>{t('common.save')}</Button>
      </div>
    </Card>
  )
}
