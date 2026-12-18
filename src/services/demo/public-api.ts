// Public ordering (no actor): used by the customer site (Phase 5). The server (this file) is the authority: it ignores any client price/total,
// loads products by id from the db, and checks tenancy (QR manipulation!), availability, opening hours and delivery rules.
// Phase 6: the same logic becomes an edge function / RPC with a rate limit per IP.
import { broadcast } from '@/lib/realtime'
import { RuleError } from '../errors'
import type { PublicApi, PublicRestaurant } from '../types'
import { db, makeLog, state, wait } from './auth'
import { buildOrder, isOpenNow, sha256Hex, validTable, withNewOrder } from './orders-core'

const RATE_WINDOW_MS = 60_000
const RATE_MAX = 5
let hits: number[] = []
/** Test helper. */
export const resetPublicRateLimit = () => { hits = [] }

function activeBySlug(slug: string) {
  const r = db().restaurants.find((x) => x.slug === String(slug ?? '') && x.status === 'active')
  if (!r) throw new RuleError('restaurant_not_found')
  return r
}

function randomToken() {
  const b = new Uint8Array(24)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

export const publicApi: PublicApi = {
  async getRestaurantBySlug(slug) {
    await wait(150)
    const r = activeBySlug(slug)
    const d = db()
    const restaurant: PublicRestaurant = {
      id: r.id, name: r.name, slug: r.slug, logo_url: r.logo_url, cover_image_url: r.cover_image_url, description: r.description,
      primary_color: r.primary_color, secondary_color: r.secondary_color, address: r.address, phone: r.phone, social_links: r.social_links,
      opening_hours: r.opening_hours, delivery: r.delivery, is_open: isOpenNow(r.opening_hours),
    }
    const categories = d.categories.filter((c) => c.restaurant_id === r.id && c.is_active).sort((a, b) => a.sort_order - b.sort_order)
    const ok = new Set(categories.map((c) => c.id))
    return { restaurant, categories, products: d.products.filter((p) => p.restaurant_id === r.id && p.is_available && ok.has(p.category_id)) }
  },

  async resolveTable(slug, tableId) {
    await wait(80)
    const r = activeBySlug(slug)
    const t = validTable(db(), r.id, tableId)
    return { id: t.id, name: t.name, capacity: t.capacity }
  },

  async createOrder(input) {
    await wait(250)
    const now = Date.now()
    hits = hits.filter((h) => now - h < RATE_WINDOW_MS)
    if (hits.length >= RATE_MAX) throw new RuleError('rate_limited')
    hits.push(now)
    const r = activeBySlug(input.slug)
    if (!isOpenNow(r.opening_hours, now)) throw new RuleError('restaurant_closed')
    const { order, items } = buildOrder(db(), {
      restaurant: r, type: input.type, tableId: input.tableId, items: input.items, name: input.customer?.name, phone: input.customer?.phone,
      address: input.customer?.address, instructions: input.customer?.instructions, notes: input.notes, createdBy: null,
    })
    const token = randomToken()
    const hash = await sha256Hex(token)
    state().setDb((s) => ({
      ...withNewOrder(s, order, items, hash),
      activity: [makeLog({ id: 'public', name: 'Mehmon' }, 'order.created', 'order', order.id, r.id, { number: order.number, type: order.type, total: order.total, channel: 'public' }), ...s.activity],
    }))
    broadcast('orders', r.id, true)
    if (order.table_id) broadcast('tables', r.id)
    return { orderId: order.id, number: order.number, trackingToken: token }
  },

  async trackOrder(orderId, trackingToken) {
    await wait(100)
    const hash = await sha256Hex(String(trackingToken ?? ''))
    const d = db()
    const row = d.order_tracking.find((t) => t.order_id === orderId)
    // Same error for "no such order" and "wrong token": never reveal which orders exist.
    if (!row || row.token_hash !== hash) throw new RuleError('tracking_invalid')
    const o = d.orders.find((x) => x.id === orderId)
    if (!o) throw new RuleError('tracking_invalid')
    return {
      number: o.number, status: o.status, type: o.type, created_at: o.created_at,
      restaurant_name: d.restaurants.find((r) => r.id === o.restaurant_id)?.name ?? '',
      items: d.order_items.filter((i) => i.order_id === o.id).map((i) => ({ name: i.name_snapshot, quantity: i.quantity, unit_price: i.unit_price })),
      subtotal: o.subtotal, delivery_fee: o.delivery_fee, total: o.total, history: o.status_history.map((h) => ({ status: h.status, at: h.at })),
    }
  },
}
