// Pure order policy (no React, no db). The demo service enforces it on every mutation; Phase 6 moves the same rules into the database.
import type { RestaurantPermission } from '@/features/administrators/permissions'
import type { OrderStatus, OrderType, TableStatus } from '@/types/db'

export const ORDER_STATUSES: OrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'served', 'completed', 'cancelled']
export const ACTIVE_STATUSES: OrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'served']
export const isActiveStatus = (s: OrderStatus) => ACTIVE_STATUSES.includes(s)
export const isFinalStatus = (s: OrderStatus) => s === 'completed' || s === 'cancelled'

interface OrderLike { status: OrderStatus; type: OrderType }

/** Legal moves. Nothing leaves completed / cancelled. A ready order can no longer be cancelled. */
export function nextStatuses(o: OrderLike): OrderStatus[] {
  switch (o.status) {
    case 'new': return ['accepted', 'cancelled']
    case 'accepted': return ['preparing', 'cancelled']
    case 'preparing': return ['ready', 'cancelled']
    case 'ready': return [o.type === 'dine_in' ? 'served' : 'completed']
    case 'served': return ['completed']
    default: return []
  }
}
export const canTransition = (o: OrderLike, next: OrderStatus) => nextStatuses(o).includes(next)

/** preparing / ready belong to the kitchen; everything else to whoever manages orders (kitchen cannot accept). */
export const requiredPermission = (next: OrderStatus): RestaurantPermission =>
  next === 'preparing' || next === 'ready' ? 'kitchen.update' : 'orders.manage'

export const canActorSet = (perms: readonly string[], next: OrderStatus) => perms.includes(requiredPermission(next))

/** Drives the UI buttons: legal AND permitted. */
export const allowedNextStatuses = (o: OrderLike, perms: readonly string[]): OrderStatus[] =>
  nextStatuses(o).filter((s) => canActorSet(perms, s))

/** Every cancellation needs a reason. */
export const requiresReason = (next: OrderStatus) => next === 'cancelled'

/** The "main" (non-cancel) next step, used for the primary button. */
export const primaryNext = (o: OrderLike): OrderStatus | null => nextStatuses(o).find((s) => s !== 'cancelled') ?? null

/** Table side-effects. `otherActive` = other active orders still on the same table. Returns null = leave the table as is. */
export function tableStatusAfter(event: 'created' | 'closed', otherActive: number): TableStatus | null {
  if (event === 'created') return 'occupied'
  return otherActive === 0 ? 'cleaning' : null
}
