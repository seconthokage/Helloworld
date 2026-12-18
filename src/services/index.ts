import { demoApi } from './demo/api'
import { restaurantApi as demoRestaurantApi } from './demo/restaurant'
import { ordersApi as demoOrdersApi } from './demo/orders-api'
import { publicApi as demoPublicApi } from './demo/public-api'
import type { OrdersApi, PlatformApi, PublicApi, RestaurantApi } from './types'

const mode = (import.meta.env.VITE_DATA_MODE as string | undefined) ?? 'demo'
export const isDemoMode = mode === 'demo'

function createApi(): PlatformApi {
  if (mode === 'supabase') throw new Error('Supabase mode is not configured yet (Phase 6). Set VITE_DATA_MODE=demo.')
  return demoApi
}

export const api: PlatformApi = createApi()
export const restaurantApi: RestaurantApi = demoRestaurantApi
export const ordersApi: OrdersApi = demoOrdersApi
export const publicApi: PublicApi = demoPublicApi
