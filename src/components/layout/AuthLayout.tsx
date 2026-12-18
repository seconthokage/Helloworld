import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/shared/Logo'
import { PageSkeleton } from './AdminShell'

export function AuthLayout() {
  return (
    <div className="theme-admin flex min-h-screen flex-col items-center justify-center gap-6 bg-background p-4 text-foreground">
      <Link to="/"><Logo size="lg" showSlogan /></Link>
      <div className="w-full max-w-md rounded-xl border bg-card p-6">
        <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
      </div>
    </div>
  )
}
