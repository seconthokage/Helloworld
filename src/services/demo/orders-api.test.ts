import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  const mem = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    value: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear() },
    configurable: true,
  })
})

import { useSession } from '@/stores/session'
import { ForbiddenError, RuleError } from '../errors'
import { ordersApi as api } from './orders-api'
import { publicApi, resetPublicRateLimit } from './public-api'
import { SEED } from './seed'
import { useDemoStore } from './store'

const db = () => useDemoStore.getState().db
const signIn = (name: string) => useSession.setState({ user: db().profiles.find((p) => p.full_name === name)! })
const A = () => db().restaurants[0]
const B = () => db().restaurants[1]
const prod = (rid: string, available = true) => {
  if (!available) useDemoStore.getState().setDb((d) => ({ ...d, products: d.products.map((p, i) => (p.restaurant_id === rid && i === d.products.findIndex((x) => x.restaurant_id === rid) ? { ...p, is_available: false } : p)) }))
  return db().products.find((p) => p.restaurant_id === rid && p.is_available === available)!
}
const busy = () => new Set(db().orders.filter((o) => !['completed', 'cancelled'].includes(o.status)).map((o) => o.table_id))
const table = (rid: string) => db().tables.find((t) => t.restaurant_id === rid && t.is_active && !busy().has(t.id))!
const open = () => useDemoStore.getState().setDb((d) => ({
  ...d, restaurants: d.restaurants.map((r) => ({ ...r, opening_hours: Object.fromEntries(Object.keys(r.opening_hours).map((k) => [k, { open: '00:00', close: '23:59', closed: false }])) as typeof r.opening_hours })),
}))
const customer = { name: 'Aziz', phone: '+998901234567' }
const place = (over = {}) => publicApi.createOrder({ slug: A().slug, type: 'dine_in', tableId: table(A().id).id, items: [{ productId: prod(A().id).id, quantity: 2 }], customer, ...over })

beforeEach(() => {
  useDemoStore.getState().reset()
  useSession.setState({ user: null })
  resetPublicRateLimit()
  open()
})

describe('seed', () => {
  it('stays small enough for localStorage', () => {
    expect(JSON.stringify(SEED).length).toBeLessThan(2_000_000)
  })
  it('has live orders for the demo restaurant', () => {
    const live = db().orders.filter((o) => o.restaurant_id === A().id)
    for (const s of ['new', 'accepted', 'preparing', 'ready']) expect(live.some((o) => o.status === s)).toBe(true)
  })
})

describe('public ordering', () => {
  it('ignores client prices and totals', async () => {
    const p = prod(A().id)
    const r = await place({ items: [{ productId: p.id, quantity: 2, price: 1, unit_price: 1 }], total: 1, subtotal: 1 })
    const o = db().orders.find((x) => x.id === r.orderId)!
    expect(o.subtotal).toBe(p.price * 2)
    expect(o.total).toBe(p.price * 2)
    expect(db().order_items.find((i) => i.order_id === o.id)!.unit_price).toBe(p.price)
    expect(db().tables.find((t) => t.id === o.table_id)!.status).toBe('occupied')
  })
  it('rejects a product of another restaurant', async () => {
    await expect(place({ items: [{ productId: prod(B().id).id, quantity: 1 }] })).rejects.toMatchObject({ code: 'product_invalid' })
  })
  it('rejects a table of another restaurant (QR manipulation)', async () => {
    await expect(place({ tableId: table(B().id).id })).rejects.toMatchObject({ code: 'table_invalid' })
    await expect(publicApi.resolveTable(A().slug, table(B().id).id)).rejects.toMatchObject({ code: 'table_invalid' })
  })
  it('rejects unavailable products, bad quantities and closed or suspended restaurants', async () => {
    await expect(place({ items: [{ productId: prod(A().id, false).id, quantity: 1 }] })).rejects.toMatchObject({ code: 'product_unavailable' })
    await expect(place({ items: [{ productId: prod(A().id).id, quantity: 51 }] })).rejects.toMatchObject({ code: 'invalid_quantity' })
    const susp = db().restaurants.find((r) => r.status === 'suspended')!
    await expect(place({ slug: susp.slug })).rejects.toMatchObject({ code: 'restaurant_not_found' })
    await expect(publicApi.getRestaurantBySlug(susp.slug)).rejects.toBeInstanceOf(RuleError)
    useDemoStore.getState().setDb((d) => ({ ...d, restaurants: d.restaurants.map((r) => ({ ...r, opening_hours: Object.fromEntries(Object.keys(r.opening_hours).map((k) => [k, { open: '10:00', close: '11:00', closed: true }])) as typeof r.opening_hours })) }))
    await expect(place()).rejects.toMatchObject({ code: 'restaurant_closed' })
  })
  it('tracking needs the right token and only the hash is stored', async () => {
    const r = await place()
    expect((await publicApi.trackOrder(r.orderId, r.trackingToken)).items.length).toBe(1)
    await expect(publicApi.trackOrder(r.orderId, 'wrong')).rejects.toMatchObject({ code: 'tracking_invalid' })
    expect(JSON.stringify(db().order_tracking)).not.toContain(r.trackingToken)
  })
  it('rate limits to 5 per minute', async () => {
    for (let i = 0; i < 5; i++) await place()
    await expect(place()).rejects.toMatchObject({ code: 'rate_limited' })
  })
})

describe('staff permissions and tenancy', () => {
  it('waiter accepts, kitchen cooks; neither can do the other\'s step', async () => {
    const r = await place()
    signIn('Ulugʻbek Shermatov')
    await expect(api.updateOrderStatus(A().id, r.orderId, 'cancelled', 'sabab yoq')).rejects.toBeInstanceOf(ForbiddenError)
    await expect(api.updateOrderStatus(A().id, r.orderId, 'accepted')).rejects.toBeInstanceOf(ForbiddenError)
    signIn('Doniyor Xolmatov')
    await api.updateOrderStatus(A().id, r.orderId, 'accepted')
    await expect(api.updateOrderStatus(A().id, r.orderId, 'preparing')).rejects.toBeInstanceOf(ForbiddenError)
    signIn('Ulugʻbek Shermatov')
    await api.updateOrderStatus(A().id, r.orderId, 'preparing')
    await api.updateOrderStatus(A().id, r.orderId, 'ready')
    await expect(api.updateOrderStatus(A().id, r.orderId, 'completed')).rejects.toBeInstanceOf(ForbiddenError)
    signIn('Doniyor Xolmatov')
    await expect(api.updateOrderStatus(A().id, r.orderId, 'completed')).rejects.toMatchObject({ code: 'invalid_transition' })
    await api.updateOrderStatus(A().id, r.orderId, 'served')
    await api.updateOrderStatus(A().id, r.orderId, 'completed')
    const o = db().orders.find((x) => x.id === r.orderId)!
    expect(o.status_history.map((h) => h.status)).toEqual(['new', 'accepted', 'preparing', 'ready', 'served', 'completed'])
    expect(db().tables.find((t) => t.id === o.table_id)!.status).toBe('cleaning')
  })
  it('cancel requires a reason', async () => {
    const r = await place()
    signIn('Doniyor Xolmatov')
    await expect(api.updateOrderStatus(A().id, r.orderId, 'cancelled')).rejects.toMatchObject({ code: 'reason_required' })
    expect((await api.updateOrderStatus(A().id, r.orderId, 'cancelled', 'mijoz fikridan qaytdi')).status).toBe('cancelled')
  })
  it('staff of A cannot list or update B\'s orders', async () => {
    signIn('Doniyor Xolmatov')
    await expect(api.listOrders(B().id, {})).rejects.toBeInstanceOf(ForbiddenError)
    const bo = db().orders.find((o) => o.restaurant_id === B().id)!
    await expect(api.updateOrderStatus(B().id, bo.id, 'accepted')).rejects.toBeInstanceOf(ForbiddenError)
    await expect(api.getOrder(A().id, bo.id)).rejects.toMatchObject({ code: 'not_found' })
    await expect(api.updateOrderStatus(A().id, bo.id, 'accepted')).rejects.toMatchObject({ code: 'not_found' })
  })
  it('tables with active orders cannot be deleted', async () => {
    const r = await place()
    const o = db().orders.find((x) => x.id === r.orderId)!
    useSession.setState({ user: db().profiles.find((p) => p.id === A().owner_id)! })
    await expect(api.deleteTable(A().id, o.table_id!)).rejects.toMatchObject({ code: 'table_has_orders' })
  })
})
