import type { Restaurant } from '@/types/db'
import { cn } from '@/lib/utils'
import { initialOf, onColor } from './utils'

export function RestaurantAvatar({ restaurant, className }: { restaurant: Pick<Restaurant, 'name' | 'logo_url' | 'primary_color'>; className?: string }) {
  return restaurant.logo_url ? (
    <img src={restaurant.logo_url} alt="" className={cn('size-9 shrink-0 rounded-lg object-cover', className)} />
  ) : (
    <span
      aria-hidden
      className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold', className)}
      style={{ background: restaurant.primary_color, color: onColor(restaurant.primary_color) }}
    >
      {initialOf(restaurant.name)}
    </span>
  )
}
