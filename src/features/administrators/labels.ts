import type { TKey } from '@/lib/i18n'
import type { PlatformPermission, RestaurantPermission } from './permissions'

export type Scope = 'platform' | 'restaurant'
const k = (p: string) => p.replace('.', '_')
export const permLabelKey = (scope: Scope, p: string) => `sa.adm.perm${scope === 'platform' ? 'P' : 'R'}.${k(p)}` as TKey
export const permDescKey = (scope: Scope, p: string) => `sa.adm.perm${scope === 'platform' ? 'P' : 'R'}d.${k(p)}` as TKey

export const PLATFORM_GROUPS: { label: TKey; perms: PlatformPermission[] }[] = [
  { label: 'sa.adm.gRestaurants', perms: ['restaurants.view', 'restaurants.manage', 'applications.review'] },
  { label: 'sa.adm.gPeople', perms: ['users.view', 'admins.view', 'admins.invite', 'admins.manage'] },
  { label: 'sa.adm.gBusiness', perms: ['subscriptions.view', 'subscriptions.manage', 'analytics.view'] },
  { label: 'sa.adm.gSystem', perms: ['activity.view', 'notifications.view', 'settings.manage', 'support.access'] },
]
export const RESTAURANT_GROUPS: { label: TKey; perms: RestaurantPermission[] }[] = [
  { label: 'sa.adm.gOrders', perms: ['orders.view', 'orders.manage', 'kitchen.view', 'kitchen.update'] },
  { label: 'sa.adm.gMenu', perms: ['menu.manage', 'categories.manage', 'promotions.manage'] },
  { label: 'sa.adm.gHall', perms: ['tables.view', 'tables.manage'] },
  { label: 'sa.adm.gInsight', perms: ['customers.view', 'analytics.view'] },
  { label: 'sa.adm.gManagement', perms: ['staff.manage', 'settings.manage', 'branding.manage'] },
]
