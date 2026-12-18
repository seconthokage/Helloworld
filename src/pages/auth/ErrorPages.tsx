import { FileQuestion, ShieldOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { buttonVariants } from '@/components/ui/button'
import { useT } from '@/hooks/useT'

function Screen({ children }: { children: React.ReactNode }) {
  return <div className="theme-admin flex min-h-screen items-center justify-center bg-background p-4 text-foreground"><div className="w-full max-w-md">{children}</div></div>
}

export function ForbiddenPage() {
  const { t } = useT()
  return (
    <Screen>
      <EmptyState icon={ShieldOff} title={t('errors.forbiddenTitle')} description={t('errors.forbiddenText')} action={<Link to="/login" className={buttonVariants()}>{t('auth.backToLogin')}</Link>} />
    </Screen>
  )
}

export function NotFoundPage() {
  const { t } = useT()
  return (
    <Screen>
      <EmptyState icon={FileQuestion} title={t('errors.notFoundTitle')} description={t('errors.notFoundText')} action={<Link to="/" className={buttonVariants()}>{t('common.backHome')}</Link>} />
    </Screen>
  )
}
