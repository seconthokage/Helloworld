import { describe, expect, it } from 'vitest'
import type { OrderStatus, OrderType } from '@/types/db'
import { ORDER_STATUSES, allowedNextStatuses, canActorSet, canTransition, nextStatuses, primaryNext, requiresReason, tableStatusAfter } from './policy'

const o = (status: OrderStatus, type: OrderType = 'dine_in') => ({ status, type })

describe('order transitions', () => {
  it('follows the allowed graph', () => {
    expect(nextStatuses(o('new'))).toEqual(['accepted', 'cancelled'])
    expect(nextStatuses(o('accepted'))).toEqual(['preparing', 'cancelled'])
    expect(nextStatuses(o('preparing'))).toEqual(['ready', 'cancelled'])
    expect(nextStatuses(o('ready', 'dine_in'))).toEqual(['served'])
    expect(nextStatuses(o('ready', 'delivery'))).toEqual(['completed'])
    expect(nextStatuses(o('served'))).toEqual(['completed'])
  })
  it('nothing leaves completed / cancelled and nothing skips steps', () => {
    for (const s of ORDER_STATUSES) {
      expect(canTransition(o('completed'), s)).toBe(false)
      expect(canTransition(o('cancelled'), s)).toBe(false)
    }
    expect(canTransition(o('new'), 'ready')).toBe(false)
    expect(canTransition(o('ready', 'delivery'), 'served')).toBe(false)
    expect(canTransition(o('ready'), 'cancelled')).toBe(false)
  })
  it('requires a reason for cancellation only', () => {
    expect(requiresReason('cancelled')).toBe(true)
    expect(requiresReason('accepted')).toBe(false)
  })
  it('primary step skips cancel', () => {
    expect(primaryNext(o('new'))).toBe('accepted')
    expect(primaryNext(o('completed'))).toBeNull()
  })
})

describe('who may do what', () => {
  const waiter = ['orders.view', 'orders.manage']
  const kitchen = ['kitchen.view', 'kitchen.update']
  it('kitchen: preparing and ready only', () => {
    expect(canActorSet(kitchen, 'preparing')).toBe(true)
    expect(canActorSet(kitchen, 'ready')).toBe(true)
    for (const s of ['accepted', 'served', 'completed', 'cancelled'] as const) expect(canActorSet(kitchen, s)).toBe(false)
  })
  it('waiter: not preparing / ready', () => {
    expect(canActorSet(waiter, 'preparing')).toBe(false)
    expect(canActorSet(waiter, 'ready')).toBe(false)
    expect(canActorSet(waiter, 'accepted')).toBe(true)
    expect(canActorSet(waiter, 'cancelled')).toBe(true)
  })
  it('allowedNextStatuses combines graph and permissions', () => {
    expect(allowedNextStatuses(o('new'), kitchen)).toEqual([])
    expect(allowedNextStatuses(o('accepted'), kitchen)).toEqual(['preparing'])
    expect(allowedNextStatuses(o('preparing'), waiter)).toEqual(['cancelled'])
    expect(allowedNextStatuses(o('preparing'), [...waiter, ...kitchen])).toEqual(['ready', 'cancelled'])
  })
})

describe('table side-effects', () => {
  it('occupied on create; cleaning only when no other active order', () => {
    expect(tableStatusAfter('created', 0)).toBe('occupied')
    expect(tableStatusAfter('closed', 0)).toBe('cleaning')
    expect(tableStatusAfter('closed', 1)).toBeNull()
  })
})
