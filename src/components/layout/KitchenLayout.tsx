import { LogOut } from 'lucide-react'
import { Suspense } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { useT } from '@/hooks/useT'
import { useSession } from '@/stores/session'
import { PageSkeleton } from './AdminShell'

export function KitchenLayout() {
  const { t } = useT()
  const nav = useNavigate()
  const { user, signOut } = useSession()
  return (
    <div className="theme-admin flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <Logo size="sm" />
        <div className="flex items-center gap-3 text-sm">
          <span className="text-muted-foreground">{user?.full_name}</span>
          <Button variant="ghost" size="sm" onClick={() => { signOut(); nav('/login') }}><LogOut /> {t('common.signOut')}</Button>
        </div>
      </header>
      <main className="flex-1 p-4"><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></main>
    </div>
  )
}
