import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageSkeleton } from '@/components/layout/AdminShell'
import { hasPlatformPerm, type PlatformPermission, type RestaurantPermission } from '@/features/administrators/permissions'
import { actorFromMine, useMyPermissions } from '@/features/administrators/hooks'
import { useRestaurantPerms } from '@/features/restaurant/hooks'
import { useDemoStore } from '@/services/demo/store'
import { useSession } from '@/stores/session'
import type { PlatformRole, RestaurantRole } from '@/types/db'

// Client-side guards are UX only. Phase 6 enforces access server-side (Supabase RLS); the demo service layer
// already re-checks every call against the fresh profile, so a forged session cannot widen its access.

/** Fresh profile from the db (not the session's cached copy). Suspended or deleted accounts are signed out. */
function useFreshProfile() {
  const user = useSession((s) => s.user)
  const signOut = useSession((s) => s.signOut)
  const fresh = useDemoStore((s) => (user ? s.db.profiles.find((p) => p.id === user.id) : undefined))
  const blocked = !!user && (!fresh || fresh.status === 'suspended')
  useEffect(() => { if (blocked) signOut() }, [blocked, signOut])
  return { user, fresh, blocked }
}

const loginUrl = (pathname: string, search: string) => `/login?next=${encodeURIComponent(pathname + search)}`

export function RequireAuth() {
  const { user, blocked } = useFreshProfile()
  const loc = useLocation()
  if (blocked) return <Navigate to="/login?reason=suspended" replace />
  if (!user) return <Navigate to={loginUrl(loc.pathname, loc.search)} replace />
  return <Outlet />
}

export function RequirePlatformRole({ roles }: { roles: PlatformRole[] }) {
  const { user, fresh, blocked } = useFreshProfile()
  const loc = useLocation()
  if (blocked) return <Navigate to="/login?reason=suspended" replace />
  if (!user || !fresh) return <Navigate to={loginUrl(loc.pathname, loc.search)} replace />
  if (!roles.includes(fresh.platform_role)) return <Navigate to="/403" replace />
  return <Outlet />
}

/** Fresh membership from the db (not the role cached in the session): role changes, suspension or removal apply immediately. */
export function RequireRestaurantRole({ roles }: { roles: RestaurantRole[] }) {
  const { user, blocked } = useFreshProfile()
  const restaurantId = useSession((s) => s.restaurantId)
  const role = useDemoStore((s) =>
    user && restaurantId ? s.db.members.find((m) => m.user_id === user.id && m.restaurant_id === restaurantId && m.status === 'active')?.role : undefined)
  const loc = useLocation()
  if (blocked) return <Navigate to="/login?reason=suspended" replace />
  if (!user) return <Navigate to={loginUrl(loc.pathname, loc.search)} replace />
  if (!role || !roles.includes(role)) return <Navigate to="/403" replace />
  return <Outlet />
}

/** Restaurant route guard by permission (UX only; the service re-checks). */
export function RequireRestaurantPerm({ perms }: { perms: RestaurantPermission[] }) {
  const { canAny, isLoading } = useRestaurantPerms()
  if (isLoading) return <PageSkeleton />
  if (!canAny(perms)) return <Navigate to="/403" replace />
  return <Outlet />
}

/** Platform route guard by permission (UX only; the service re-checks). */
export function RequirePermission({ perm }: { perm: PlatformPermission }) {
  const q = useMyPermissions()
  if (q.isLoading) return <PageSkeleton />
  if (!q.data || !hasPlatformPerm(actorFromMine(q.data), perm)) return <Navigate to="/403" replace />
  return <Outlet />
}
