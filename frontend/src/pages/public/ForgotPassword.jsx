import { Link } from 'react-router-dom'
import { useLang } from '../../context/LanguageContext'
import { Alert } from '../../components/ui'
import AuthShell from './AuthShell'

// The backend has no forgot-password / reset-token endpoint (see README "Backend gaps"),
// so this page explains the real options instead of pretending an email was sent.
export default function ForgotPassword() {
  const { t } = useLang()
  return (
    <AuthShell title={t('auth.forgotTitle')} footer={<Link to="/login" className="font-extrabold text-brand-700 underline">{t('auth.backToLogin')}</Link>}>
      <div className="space-y-4">
        <Alert tone="info">{t('auth.resetUnavailable')}</Alert>
        <h2 className="text-lg font-extrabold">{t('role.patient')}</h2>
        <p>{t('auth.forgotPatient')}</p>
        <h2 className="text-lg font-extrabold">{t('role.caregiver')}</h2>
        <p>{t('auth.forgotCaregiver')}</p>
      </div>
    </AuthShell>
  )
}
