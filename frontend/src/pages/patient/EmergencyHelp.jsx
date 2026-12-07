import { useState } from 'react'
import { AlertTriangle, Siren } from 'lucide-react'
import { useLang } from '../../context/LanguageContext'
import useFetch from '../../hooks/useFetch'
import { emergencyApi } from '../../services/endpoints'
import { errorMessage } from '../../services/api'
import { Alert, Badge, Card, ConfirmDialog, PageHeader } from '../../components/ui'
import ContactList from '../../components/ContactList'
import { formatDateTime } from '../../utils/format'

const statusTone = { pending: 'amber', acknowledged: 'teal', resolved: 'green' }

export default function EmergencyHelp() {
  const { t, lang } = useLang()
  const [confirm, setConfirm] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const mine = useFetch(() => emergencyApi.mine(), [])

  const send = async () => {
    setSending(true)
    setError('')
    try {
      const res = await emergencyApi.create()
      setResult(res)
      mine.reload()
    } catch (err) {
      setError(errorMessage(err, t))
    } finally {
      setSending(false)
      setConfirm(false)
    }
  }

  return (
    <>
      <PageHeader icon={AlertTriangle} title={t('nav.emergency')} subtitle={t('em.subtitle')} />
      <div className="space-y-6">
        <Alert tone="warning">{t('em.disclaimer')}</Alert>

        <div className="flex flex-col items-center rounded-3xl bg-red-50 p-6 text-center sm:p-10">
          <button
            onClick={() => setConfirm(true)}
            className="flex h-56 w-56 flex-col items-center justify-center gap-2 rounded-full border-8 border-red-200 bg-red-700 text-3xl font-extrabold text-white shadow-xl transition-transform hover:scale-105 active:scale-95 sm:h-64 sm:w-64"
          >
            <Siren className="h-16 w-16" aria-hidden="true" />
            {t('em.button')}
          </button>
          <p className="mt-5 max-w-md text-lg">{t('em.buttonHelp')}</p>
        </div>

        <Alert tone="error">{error}</Alert>
        {error && <p className="font-bold">{t('em.callInstead')}</p>}

        {result && (
          <Alert tone="success">
            <p className="text-lg font-extrabold">{result.message}</p>
            <p className="mt-1 font-normal">{result.notice}</p>
          </Alert>
        )}

        <Card>
          <h2 className="mb-3 text-xl font-extrabold">{t('em.contacts')}</h2>
          <ContactList caregiver={result?.contact?.caregiver} contacts={result?.contact?.emergencyContacts || []} />
          {!result && <p className="mt-3 text-sm text-slate-600">{t('em.contactsAfter')}</p>}
        </Card>

        <Card>
          <h2 className="mb-3 text-xl font-extrabold">{t('em.history')}</h2>
          {mine.loading ? <p>{t('common.loading')}</p> : mine.error ? <Alert tone="error">{mine.error}</Alert> : (mine.data?.alerts || []).length === 0 ? (
            <p className="text-slate-600">{t('em.noHistory')}</p>
          ) : (
            <ul className="divide-y divide-brand-100">
              {mine.data.alerts.slice(0, 5).map((a) => (
                <li key={a._id} className="flex items-center justify-between gap-3 py-3">
                  <span>{formatDateTime(a.createdAt, lang)}</span>
                  <Badge tone={statusTone[a.status]}>{t(`em.status.${a.status}`)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog open={confirm} danger loading={sending} title={t('em.confirmTitle')} message={t('em.confirmText')} confirmLabel={t('em.confirmYes')} onConfirm={send} onClose={() => setConfirm(false)} />
    </>
  )
}
