import { Link } from 'react-router-dom'
import { useLang } from '../../context/LanguageContext'
import { Alert } from '../../components/ui'
import AuthShell from './AuthShell'

// No reset-token endpoint exists on the backend yet, so a token form would be fake. Signed-in users change
// their password from Settings (PUT /auth/change-password).
export default function ResetPassword() {
  const { t } = useLang()
  return (
    <AuthShell title={t('auth.resetTitle')} footer={<Link to="/login" className="font-extrabold text-brand-700 underline">{t('auth.backToLogin')}</Link>}>
      <Alert tone="info">{t('auth.resetUnavailable')}</Alert>
      <p className="mt-4">{t('auth.resetHint')}</p>
    </AuthShell>
  )
}
