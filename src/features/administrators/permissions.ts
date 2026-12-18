// Pure authorization policy (no React). Mirrors the future role_permissions + user_permission_overrides tables.
// The demo service layer calls these with the *fresh* actor loaded from the db; Phase 6 moves the same rules into RLS / edge functions.
import type { PlatformRole, RestaurantRole, UserPermissionOverride } from '@/types/db'

export const PLATFORM_PERMISSIONS = [
  'restaurants.view', 'restaurants.manage', 'applications.review', 'users.view', 'admins.view', 'admins.invite', 'admins.manage',
  'subscriptions.view', 'subscriptions.manage', 'analytics.view', 'activity.view', 'notifications.view', 'settings.manage', 'support.access',
] as const

export const RESTAURANT_PERMISSIONS = [
  'orders.view', 'orders.manage', 'kitchen.view', 'kitchen.update', 'menu.manage', 'categories.manage', 'tables.view', 'tables.manage',
  'staff.manage', 'customers.view', 'analytics.view', 'promotions.manage', 'settings.manage', 'branding.manage',
] as const

export type PlatformPermission = (typeof PLATFORM_PERMISSIONS)[number]
export type RestaurantPermission = (typeof RESTAURANT_PERMISSIONS)[number]

export type StaffRole = 'platform_admin' | RestaurantRole | 'super_admin'
export const ALL_ROLES: StaffRole[] = ['super_admin', 'platform_admin', 'restaurant_owner', 'restaurant_manager', 'waiter', 'kitchen_staff']
export const RESTAURANT_ROLES: RestaurantRole[] = ['restaurant_owner', 'restaurant_manager', 'waiter', 'kitchen_staff']

/** role_permissions table. */
export const ROLE_DEFAULTS: Record<StaffRole, readonly string[]> = {
  super_admin: PLATFORM_PERMISSIONS,
  platform_admin: [],
  restaurant_owner: RESTAURANT_PERMISSIONS,
  restaurant_manager: [],
  waiter: ['orders.view', 'orders.manage', 'tables.view'],
  kitchen_staff: ['kitchen.view', 'kitchen.update'],
}

export const isRestaurantRole = (r: string): r is RestaurantRole => (RESTAURANT_ROLES as string[]).includes(r)
const isFixedRole = (r: StaffRole) => r === 'super_admin' || r === 'restaurant_owner'

/** Effective = role defaults + grants - revokes. Owner / super_admin can never be reduced. */
export function effectivePermissions(role: StaffRole, overrides: Pick<UserPermissionOverride, 'permission' | 'effect'>[]): string[] {
  const set = new Set<string>(ROLE_DEFAULTS[role])
  for (const o of overrides) if (o.effect === 'grant') set.add(o.permission)
  if (!isFixedRole(role)) for (const o of overrides) if (o.effect === 'revoke') set.delete(o.permission)
  return [...set]
}

/** Turns a desired permission set into override rows relative to the role defaults. */
export function diffFromDefaults(role: StaffRole, desired: string[]): { grants: string[]; revokes: string[] } {
  if (isFixedRole(role)) return { grants: [], revokes: [] }
  const defaults = new Set<string>(ROLE_DEFAULTS[role])
  const want = new Set(desired)
  return { grants: [...want].filter((p) => !defaults.has(p)), revokes: [...defaults].filter((p) => !want.has(p)) }
}

export interface ActorMembership { restaurant_id: string; role: RestaurantRole; status: 'active' | 'suspended' | 'invited' }
export interface Actor {
  profile: { id: string; platform_role: PlatformRole; status: 'active' | 'suspended' | 'invited' }
  memberships: ActorMembership[]
  platformPerms: string[]
  restaurantPerms: Record<string, string[]>
}

export function buildActor(
  profile: Actor['profile'], memberships: ActorMembership[], overrides: UserPermissionOverride[],
): Actor {
  const mine = overrides.filter((o) => o.user_id === profile.id)
  const platformRole = profile.platform_role
  const platformPerms = platformRole === 'super_admin' || platformRole === 'platform_admin'
    ? effectivePermissions(platformRole, mine.filter((o) => o.restaurant_id === null)) : []
  const restaurantPerms: Record<string, string[]> = {}
  for (const m of memberships) {
    if (m.status !== 'active') continue
    restaurantPerms[m.restaurant_id] = effectivePermissions(m.role, mine.filter((o) => o.restaurant_id === m.restaurant_id))
  }
  return { profile, memberships, platformPerms, restaurantPerms }
}

const active = (a: Actor) => a.profile.status === 'active'
const isSuper = (a: Actor) => active(a) && a.profile.platform_role === 'super_admin'
export const hasPlatformPerm = (a: Actor, p: PlatformPermission) => active(a) && a.platformPerms.includes(p)
export const hasRestaurantPerm = (a: Actor, restaurantId: string, p: RestaurantPermission) =>
  active(a) && (a.restaurantPerms[restaurantId]?.includes(p) ?? false)
const membership = (a: Actor, restaurantId: string) => a.memberships.find((m) => m.restaurant_id === restaurantId && m.status === 'active')
const isOwnerOf = (a: Actor, restaurantId: string) => active(a) && membership(a, restaurantId)?.role === 'restaurant_owner'
const isStaffManagerOf = (a: Actor, restaurantId: string) =>
  active(a) && membership(a, restaurantId)?.role === 'restaurant_manager' && hasRestaurantPerm(a, restaurantId, 'staff.manage')

export function canInviteRole(a: Actor, role: StaffRole, restaurantId?: string | null): boolean {
  if (!active(a) || role === 'super_admin') return false
  if (isSuper(a)) return true
  if (a.profile.platform_role === 'platform_admin' && hasPlatformPerm(a, 'admins.invite') && isRestaurantRole(role)) return true
  if (restaurantId && role !== 'platform_admin' && role !== 'restaurant_owner') {
    // Same rule as canManageUser: managers with staff.manage only handle waiter/kitchen staff.
    if (isOwnerOf(a, restaurantId)) return true
    return isStaffManagerOf(a, restaurantId) && (role === 'waiter' || role === 'kitchen_staff')
  }
  return false
}

/** Does the actor hold ANY invite right (used to show the invite button)? */
export function canInviteAny(a: Actor): boolean {
  if (!active(a)) return false
  if (isSuper(a) || hasPlatformPerm(a, 'admins.invite')) return true
  return a.memberships.some((m) => canInviteRole(a, 'waiter', m.restaurant_id))
}

/** Permissions the actor may hand to a target of `targetRole` in the scope (restaurantId null = platform scope). */
export function grantablePermissions(a: Actor, restaurantId: string | null, targetRole: StaffRole): string[] {
  if (!active(a) || targetRole === 'super_admin') return []
  if (restaurantId === null) {
    if (targetRole !== 'platform_admin') return []
    return isSuper(a) ? [...PLATFORM_PERMISSIONS] : a.platformPerms.filter((p) => (PLATFORM_PERMISSIONS as readonly string[]).includes(p))
  }
  if (!isRestaurantRole(targetRole)) return []
  if (isSuper(a)) return [...RESTAURANT_PERMISSIONS]
  // Platform admins hold no restaurant permissions of their own, so they can only hand out the role defaults.
  return (a.restaurantPerms[restaurantId] ?? []).filter((p) => (RESTAURANT_PERMISSIONS as readonly string[]).includes(p))
}

/** Callers pass only the permissions that go beyond the role defaults (defaults come with the role itself). */
export function canGrant(a: Actor, permissions: string[], restaurantId: string | null, targetRole: StaffRole): boolean {
  const ok = new Set(grantablePermissions(a, restaurantId, targetRole))
  return permissions.every((p) => ok.has(p))
}

export interface ManageTarget { id: string; role: StaffRole; restaurantId: string | null }

export function canManageUser(a: Actor, target: ManageTarget): boolean {
  if (!active(a) || a.profile.id === target.id || target.role === 'super_admin') return false
  if (target.role === 'platform_admin') return isSuper(a)
  if (!isRestaurantRole(target.role) || !target.restaurantId) return false
  if (isSuper(a)) return true
  if (a.profile.platform_role === 'platform_admin' && hasPlatformPerm(a, 'admins.manage')) return true
  if (target.role === 'restaurant_owner') return false
  if (isOwnerOf(a, target.restaurantId)) return true
  return isStaffManagerOf(a, target.restaurantId) && (target.role === 'waiter' || target.role === 'kitchen_staff')
}
