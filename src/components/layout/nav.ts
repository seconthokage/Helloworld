import {
  Activity, BarChart3, Bell, ClipboardList, CookingPot, FileText, LayoutDashboard, LineChart, Megaphone, Settings,
  ShieldCheck, ShoppingBag, Store, Table2, Tags, UserCog, Users, UtensilsCrossed, Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { PlatformPermission, RestaurantPermission } from '@/features/administrators/permissions'
import type { TKey } from '@/lib/i18n'

export interface NavItem { to: string; label: TKey; icon: LucideIcon; end?: boolean; badge?: 'applications' | 'orders'; perm?: PlatformPermission; /** any of these restaurant permissions makes the item visible (UX only) */ rperm?: RestaurantPermission[] }
export interface NavGroup { label?: TKey; items: NavItem[] }

export const platformNav: NavGroup[] = [
  {
    label: 'nav.groups.main',
    items: [
      { to: '/platform', label: 'nav.overview', icon: LayoutDashboard, end: true },
      { to: '/platform/restaurants', label: 'nav.restaurants', icon: Store, perm: 'restaurants.view' },
      { to: '/platform/applications', label: 'nav.applications', icon: FileText, badge: 'applications', perm: 'applications.review' },
    ],
  },
  {
    label: 'nav.groups.people',
    items: [
      { to: '/platform/admins', label: 'nav.admins', icon: ShieldCheck, perm: 'admins.view' },
      { to: '/platform/users', label: 'nav.users', icon: Users, perm: 'users.view' },
    ],
  },
  {
    label: 'nav.groups.business',
    items: [
      { to: '/platform/subscriptions', label: 'nav.subscriptions', icon: Wallet, perm: 'subscriptions.view' },
      { to: '/platform/revenue', label: 'nav.revenue', icon: LineChart, perm: 'analytics.view' },
      { to: '/platform/analytics', label: 'nav.analytics', icon: BarChart3, perm: 'analytics.view' },
    ],
  },
  {
    label: 'nav.groups.system',
    items: [
      { to: '/platform/activity', label: 'nav.activity', icon: Activity, perm: 'activity.view' },
      { to: '/platform/notifications', label: 'nav.notifications', icon: Bell, perm: 'notifications.view' },
      { to: '/platform/settings', label: 'nav.settings', icon: Settings, perm: 'settings.manage' },
    ],
  },
]

export const restaurantNav: NavGroup[] = [
  {
    items: [
      { to: '/dashboard', label: 'rnav.dashboard', icon: LayoutDashboard, end: true, rperm: ['orders.view', 'analytics.view'] },
      { to: '/dashboard/orders', label: 'rnav.orders', icon: ShoppingBag, badge: 'orders', rperm: ['orders.view'] },
      { to: '/dashboard/kitchen', label: 'rnav.kitchen', icon: CookingPot, rperm: ['kitchen.view'] },
      { to: '/dashboard/menu', label: 'rnav.menu', icon: UtensilsCrossed, rperm: ['menu.manage'] },
      { to: '/dashboard/categories', label: 'rnav.categories', icon: Tags, rperm: ['categories.manage'] },
      { to: '/dashboard/tables', label: 'rnav.tables', icon: Table2, rperm: ['tables.view', 'tables.manage'] },
      { to: '/dashboard/staff', label: 'rnav.staff', icon: UserCog, rperm: ['staff.manage'] },
      { to: '/dashboard/customers', label: 'rnav.customers', icon: Users, rperm: ['customers.view'] },
      { to: '/dashboard/reports', label: 'rnav.reports', icon: ClipboardList, rperm: ['analytics.view'] },
      { to: '/dashboard/promotions', label: 'rnav.promotions', icon: Megaphone, rperm: ['promotions.manage'] },
      { to: '/dashboard/settings', label: 'rnav.settings', icon: Settings, rperm: ['settings.manage', 'branding.manage'] },
    ],
  },
]

