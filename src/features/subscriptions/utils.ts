import type { TKey } from '@/lib/i18n'

const KNOWN = ['basic_menu', 'qr_menu', 'kitchen_screen', 'analytics', 'promotions', 'priority_support']

/** Known feature codes are translated, anything else is shown as typed. */
export const featureKey = (code: string): TKey | null => (KNOWN.includes(code) ? (`sa.features.${code}` as TKey) : null)
