// Simulates auth.uid() + RLS: authorization is decided from the CURRENT SESSION's actor, reloaded fresh from the db
// on every call. The UI never passes who is acting or what they may do. Phase 6: Supabase JWT + RLS / edge functions.
import type { ActivityLog } from '@/types/db'
import { hasPlatformPerm, buildActor, type Actor, type PlatformPermission } from '@/features/administrators/permissions'
import { useSession } from '@/stores/session'
import { ForbiddenError } from '../errors'
import type { Page } from '../types'
import { useDemoStore } from './store'

export const wait = (ms = 250) => new Promise<void>((r) => setTimeout(r, ms))
export const state = () => useDemoStore.getState()
export const db = () => state().db
export const uid = () => crypto.randomUUID()
export const q = (s?: string) => (s ?? '').trim().toLowerCase()

export function paginate<T>(items: T[], page = 1, pageSize = 10): Page<T> {
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length }
}

export function getActor(): Actor & { name: string } {
  const id = useSession.getState().user?.id
  const profile = id ? db().profiles.find((p) => p.id === id) : undefined
  if (!profile || profile.status !== 'active') throw new ForbiddenError('not_signed_in_or_suspended')
  const d = db()
  const a = buildActor(profile, d.members.filter((m) => m.user_id === profile.id), d.overrides)
  return { ...a, name: profile.full_name }
}

export function requirePlatform(...perms: PlatformPermission[]): Actor & { name: string } {
  const a = getActor()
  if (perms.length && !perms.some((p) => hasPlatformPerm(a, p))) throw new ForbiddenError(perms.join('|'))
  if (!perms.length && a.profile.platform_role !== 'super_admin' && a.profile.platform_role !== 'platform_admin') throw new ForbiddenError('platform_only')
  return a
}

export function requireSuperAdmin() {
  const a = getActor()
  if (a.profile.platform_role !== 'super_admin') throw new ForbiddenError('super_admin_only')
  return a
}

/** Activity entry attributed to `actor` (defaults to the current session actor). Never put tokens, hashes or passwords in metadata. */
export function makeLog(
  actor: { id: string; name: string }, action: string, entity_type: string, entity_id: string, restaurant_id: string | null, metadata: Record<string, unknown> = {},
): ActivityLog {
  return { id: uid(), actor_id: actor.id, actor_name: actor.name, action, entity_type, entity_id, restaurant_id, metadata, created_at: new Date().toISOString() }
}

export const actorRef = (a: Actor & { name: string }) => ({ id: a.profile.id, name: a.name })
