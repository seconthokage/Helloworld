import type { DeliverySettings, NotificationSettings } from '@/types/db'

export const DEFAULT_DELIVERY: DeliverySettings = { enabled: true, fee: 15000, min_order: 50000, radius_km: 7, eta_minutes: 45 }
export const DEFAULT_NOTIFY: NotificationSettings = { order_sound: true, email_on_order: false }
