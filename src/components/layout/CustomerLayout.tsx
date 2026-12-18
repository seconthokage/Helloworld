import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/shared/Logo'
import { buttonVariants } from '@/components/ui/button'
import { usePublicBranding } from '@/features/branding/hooks'
import { useT } from '@/hooks/useT'
import { cn } from '@/lib/utils'
import { PageSkeleton } from './AdminShell'

export function CustomerLayout() {
  const { t } = useT()
  const brand = usePublicBranding()
  return (
    <div className="theme-customer flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" aria-label={brand.name}><Logo /></Link>
          <Link to="/login" className={cn(buttonVariants({ size: 'lg' }))}>{t('common.signIn')}</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10"><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground">
          <span>{brand.slogan}</span>
          <span className="tnum">{t('common.footer', { year: new Date().getFullYear(), name: brand.name })}</span>
        </div>
      </footer>
    </div>
  )
}
