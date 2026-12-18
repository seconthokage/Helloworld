import { describe, expect, it } from 'vitest'
import type { UserPermissionOverride } from '@/types/db'
import {
  buildActor, canGrant, canInviteRole, canManageUser, diffFromDefaults, effectivePermissions, ROLE_DEFAULTS,
  type ActorMembership,
} from './permissions'

const R1 = 'rest-1'
const R2 = 'rest-2'
let n = 0
const ov = (user_id: string, permission: string, effect: 'grant' | 'revoke', restaurant_id: string | null = null): UserPermissionOverride =>
  ({ id: `o${n++}`, user_id, restaurant_id, permission, effect })
const mk = (id: string, role: 'super_admin' | 'platform_admin' | 'customer', mem: ActorMembership[] = [], overrides: UserPermissionOverride[] = [], status: 'active' | 'suspended' = 'active') =>
  buildActor({ id, platform_role: role, status }, mem, overrides)
const m = (restaurant_id: string, role: ActorMembership['role']): ActorMembership => ({ restaurant_id, role, status: 'active' })

const sa = mk('sa', 'super_admin')
const pa = mk('pa', 'platform_admin', [], [ov('pa', 'admins.invite', 'grant'), ov('pa', 'admins.manage', 'grant')])
const paLimited = mk('pl', 'platform_admin', [], [ov('pl', 'restaurants.view', 'grant')])
const owner1 = mk('o1', 'customer', [m(R1, 'restaurant_owner')])
const manager = mk('m1', 'customer', [m(R1, 'restaurant_manager')])
const staffManager = mk('m2', 'customer', [m(R1, 'restaurant_manager')], [ov('m2', 'staff.manage', 'grant', R1)])

describe('effective permissions', () => {
  it('manager default is empty, platform_admin default is empty', () => {
    expect(effectivePermissions('restaurant_manager', [])).toEqual([])
    expect(pa.platformPerms).toContain('admins.invite')
    expect(paLimited.platformPerms).toEqual(['restaurants.view'])
    expect(ROLE_DEFAULTS.platform_admin).toEqual([])
  })
  it('grant adds and revoke removes, but owner/super cannot be reduced', () => {
    expect(effectivePermissions('waiter', [{ permission: 'orders.manage', effect: 'revoke' }])).toEqual(['orders.view', 'tables.view'])
    expect(effectivePermissions('restaurant_owner', [{ permission: 'orders.view', effect: 'revoke' }])).toContain('orders.view')
    expect(effectivePermissions('super_admin', [{ permission: 'admins.view', effect: 'revoke' }])).toContain('admins.view')
  })
  it('diffFromDefaults', () => {
    expect(diffFromDefaults('waiter', ['orders.view', 'menu.manage'])).toEqual({ grants: ['menu.manage'], revokes: ['orders.manage', 'tables.view'] })
  })
})

describe('canInviteRole', () => {
  it('nobody can invite a super_admin', () => {
    for (const a of [sa, pa, owner1]) expect(canInviteRole(a, 'super_admin', R1)).toBe(false)
  })
  it('super admin can invite platform_admin and restaurant roles', () => {
    expect(canInviteRole(sa, 'platform_admin')).toBe(true)
    expect(canInviteRole(sa, 'restaurant_owner', R1)).toBe(true)
  })
  it('platform admin cannot invite platform_admin; can invite restaurant roles with admins.invite', () => {
    expect(canInviteRole(pa, 'platform_admin')).toBe(false)
    expect(canInviteRole(pa, 'restaurant_manager', R1)).toBe(true)
    expect(canInviteRole(paLimited, 'restaurant_manager', R1)).toBe(false)
  })
  it('owner invites only into own restaurant and never owner/platform roles', () => {
    expect(canInviteRole(owner1, 'waiter', R1)).toBe(true)
    expect(canInviteRole(owner1, 'waiter', R2)).toBe(false)
    expect(canInviteRole(owner1, 'restaurant_owner', R1)).toBe(false)
    expect(canInviteRole(owner1, 'platform_admin', R1)).toBe(false)
    expect(canInviteRole(manager, 'waiter', R1)).toBe(false)
    expect(canInviteRole(staffManager, 'waiter', R1)).toBe(true)
  })
  it('manager with staff.manage invites only waiter/kitchen, never another manager', () => {
    expect(canInviteRole(staffManager, 'waiter', R1)).toBe(true)
    expect(canInviteRole(staffManager, 'kitchen_staff', R1)).toBe(true)
    expect(canInviteRole(staffManager, 'restaurant_manager', R1)).toBe(false)
  })
  it('suspended actor is denied everywhere', () => {
    const s = mk('x', 'super_admin', [], [], 'suspended')
    expect(canInviteRole(s, 'platform_admin')).toBe(false)
    expect(canManageUser(s, { id: 'y', role: 'platform_admin', restaurantId: null })).toBe(false)
    expect(canGrant(s, ['restaurants.view'], null, 'platform_admin')).toBe(false)
  })
})

describe('canGrant', () => {
  it('rejects self-escalation: cannot grant a permission you do not hold', () => {
    expect(canGrant(pa, ['settings.manage'], null, 'platform_admin')).toBe(false)
    expect(canGrant(staffManager, ['analytics.view'], R1, 'waiter')).toBe(false)
    expect(canGrant(staffManager, ['staff.manage'], R1, 'waiter')).toBe(true)
  })
  it('super admin holds all platform perms; owner holds all of own restaurant only', () => {
    expect(canGrant(sa, ['settings.manage', 'support.access'], null, 'platform_admin')).toBe(true)
    expect(canGrant(owner1, ['menu.manage'], R1, 'restaurant_manager')).toBe(true)
    expect(canGrant(owner1, ['menu.manage'], R2, 'restaurant_manager')).toBe(false)
  })
  it('platform perms only to platform_admin, restaurant perms only to restaurant roles', () => {
    expect(canGrant(sa, ['restaurants.view'], null, 'waiter')).toBe(false)
    expect(canGrant(sa, ['menu.manage'], R1, 'platform_admin')).toBe(false)
    expect(canGrant(sa, ['restaurants.view'], null, 'super_admin')).toBe(false)
  })
})

describe('canManageUser', () => {
  it('nobody manages themselves (no self-suspend)', () => {
    expect(canManageUser(sa, { id: 'sa', role: 'super_admin', restaurantId: null })).toBe(false)
    expect(canManageUser(pa, { id: 'pa', role: 'platform_admin', restaurantId: null })).toBe(false)
    expect(canManageUser(owner1, { id: 'o1', role: 'restaurant_owner', restaurantId: R1 })).toBe(false)
  })
  it('super_admin targets are untouchable; platform_admin targets only by super_admin', () => {
    expect(canManageUser(sa, { id: 'other', role: 'super_admin', restaurantId: null })).toBe(false)
    expect(canManageUser(sa, { id: 'p', role: 'platform_admin', restaurantId: null })).toBe(true)
    expect(canManageUser(pa, { id: 'p', role: 'platform_admin', restaurantId: null })).toBe(false)
  })
  it('restaurant targets: platform admin with admins.manage, own owner; not another restaurant owner', () => {
    expect(canManageUser(pa, { id: 'w', role: 'waiter', restaurantId: R1 })).toBe(true)
    expect(canManageUser(paLimited, { id: 'w', role: 'waiter', restaurantId: R1 })).toBe(false)
    expect(canManageUser(owner1, { id: 'w', role: 'waiter', restaurantId: R1 })).toBe(true)
    expect(canManageUser(owner1, { id: 'w2', role: 'waiter', restaurantId: R2 })).toBe(false)
    expect(canManageUser(manager, { id: 'w', role: 'waiter', restaurantId: R1 })).toBe(false)
  })
})
