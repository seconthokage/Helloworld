import { Link } from 'react-router-dom'
import { useT } from '@/hooks/useT'

export default function ForgotPasswordPage() {
  const { t } = useT()
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t('auth.forgotTitle')}</h1>
      <p className="text-sm text-muted-foreground">{t('auth.phase6Notice')}</p>
      <Link to="/login" className="text-sm font-medium text-primary hover:underline">{t('auth.backToLogin')}</Link>
    </div>
  )
}
