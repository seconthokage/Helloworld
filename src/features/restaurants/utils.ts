import type { Restaurant, RestaurantStatus } from '@/types/db'

export const RESTAURANT_STATUSES: RestaurantStatus[] = ['active', 'pending', 'suspended', 'rejected']

export const initialOf = (name: string) => name.trim().slice(0, 1).toUpperCase()

/** Readable text color (black/white) for a hex background. */
export function onColor(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '#fff'
  const n = parseInt(m[1], 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.6 ? '#111' : '#fff'
}

export const canSuspend = (r: Pick<Restaurant, 'status'>) => r.status === 'active'
export const canReactivate = (r: Pick<Restaurant, 'status'>) => r.status === 'suspended'
