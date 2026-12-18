// Orders + tables for restaurant staff (demo adapter). Same model as restaurant.ts: the CURRENT actor is resolved fresh, restaurantId is only a
// selector and membership + permission are verified on every call. Policy lives in features/orders/policy.ts. Every mutation logs activity.
import { isActiveStatus, isFinalStatus, canActorSet, canTransition, requiredPermission, requiresReason, tableStatusAfter } from '@/features/orders/policy'
import { broadcast } from '@/lib/realtime'
import type { Order, OrderStatus, RestaurantTable } from '@/types/db'
import { ForbiddenError, RuleError } from '../errors'
import type { OrderCounts, OrderDetail, OrdersApi } from '../types'
import { actorRef, db, makeLog, paginate, q, state, wait } from './auth'
import { activeOrdersOnTable, buildOrder, withNewOrder } from './orders-core'
import { access, type Access } from './restaurant'

const DAY = 86_400_000
const nowIso = () => new Date().toISOString()
const logOf = (x: Access, action: string, entity: string, entityId: string, meta: Record<string, unknown> = {}) =>
  makeLog(actorRef(x.a), action, entity, entityId, x.restaurant.id, meta)

const tableName = (d: { tables: RestaurantTable[] }, id: string | null) => (id ? d.tables.find((t) => t.id === id)?.name ?? null : null)
const mine = (rid: string) => db().orders.filter((o) => o.restaurant_id === rid)
const detail = (o: Order): OrderDetail => ({ ...o, items: db().order_items.filter((i) => i.order_id === o.id), table_name: tableName(db(), o.table_id) })

function dateFrom(preset: string | undefined): [number, number] | null {
  const now = Date.now()
  const midnight = new Date(now); midnight.setUTCHours(0, 0, 0, 0)
  const m = midnight.getTime()
  if (preset === 'today') return [m, Infinity]
  if (preset === 'yesterday') return [m - DAY, m]
  if (preset === '7d') return [now - 7 * DAY, Infinity]
  if (preset === '30d') return [now - 30 * DAY, Infinity]
  return null
}

export const ordersApi: OrdersApi = {
  async listOrders(restaurantId, { status = 'all', type = 'all', search, date, page, pageSize = 15 }) {
    await wait(150)
    access(restaurantId, 'orders.view')
    let rows = mine(restaurantId)
    if (status === 'active') rows = rows.filter((o) => isActiveStatus(o.status))
    else if (status !== 'all') rows = rows.filter((o) => o.status === status)
    if (type !== 'all') rows = rows.filter((o) => o.type === type)
    const range = dateFrom(date)
    if (range) rows = rows.filter((o) => { const t = new Date(o.created_at).getTime(); return t >= range[0] && t < range[1] })
    const s = q(search).replace(/^#/, '')
    if (s) rows = rows.filter((o) => String(o.number) === s || o.customer_name.toLowerCase().includes(s) || (o.customer_phone ?? '').includes(s))
    rows = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at))
    const counts = new Map<string, number>()
    for (const i of db().order_items) counts.set(i.order_id, (counts.get(i.order_id) ?? 0) + 1)
    const p = paginate(rows, page, pageSize)
    return { total: p.total, items: p.items.map((o) => ({ ...o, items_count: counts.get(o.id) ?? 0, table_name: tableName(db(), o.table_id) })) }
  },

  async getOrderCounts(restaurantId) {
    await wait(60)
    access(restaurantId, 'orders.view', 'kitchen.view')
    const c: OrderCounts = { active: 0, all: 0, new: 0, accepted: 0, preparing: 0, ready: 0, served: 0, completed: 0, cancelled: 0 }
    for (const o of mine(restaurantId)) {
      c.all++
      c[o.status]++
      if (isActiveStatus(o.status)) c.active++
    }
    return c
  },

  async getOrder(restaurantId, orderId) {
    await wait(100)
    access(restaurantId, 'orders.view', 'kitchen.view')
    const o = mine(restaurantId).find((x) => x.id === orderId)
    if (!o) throw new RuleError('not_found')
    return detail(o)
  },

  async listKitchenOrders(restaurantId) {
    await wait(100)
    access(restaurantId, 'kitchen.view')
    const board: OrderStatus[] = ['new', 'accepted', 'preparing', 'ready']
    return mine(restaurantId).filter((o) => board.includes(o.status)).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(detail)
  },

  async updateOrderStatus(restaurantId, orderId, next, reason) {
    await wait(150)
    const x = access(restaurantId)
    if (!canActorSet(x.perms, next)) throw new ForbiddenError(requiredPermission(next))
    const cur = mine(restaurantId).find((o) => o.id === orderId)
    if (!cur) throw new RuleError('not_found')
    if (!canTransition(cur, next)) throw new RuleError('invalid_transition')
    const why = (reason ?? '').trim()
    if (requiresReason(next) && why.length < 5) throw new RuleError('reason_required')
    const at = nowIso()
    const upd: Order = {
      ...cur, status: next, updated_at: at, cancel_reason: next === 'cancelled' ? why : cur.cancel_reason,
      status_history: [...cur.status_history, { status: next, at, by: x.a.profile.id }],
    }
    let tablesChanged = false
    state().setDb((s) => {
      let tables = s.tables
      if (isFinalStatus(next) && cur.table_id) {
        const ts = tableStatusAfter('closed', activeOrdersOnTable(s, cur.table_id, cur.id).length)
        if (ts) { tables = tables.map((t) => (t.id === cur.table_id ? { ...t, status: ts } : t)); tablesChanged = true }
      }
      let customers = s.customers
      if (next === 'completed' && cur.customer_phone) {
        const c = customers.find((y) => y.restaurant_id === restaurantId && y.phone === cur.customer_phone)
        customers = c
          ? customers.map((y) => (y === c ? { ...y, orders_count: y.orders_count + 1, total_spent: y.total_spent + cur.total, last_order_at: at } : y))
          : [...customers, { id: crypto.randomUUID(), restaurant_id: restaurantId, name: cur.customer_name, phone: cur.customer_phone, orders_count: 1, total_spent: cur.total, last_order_at: at }]
      }
      return {
        ...s, tables, customers, orders: s.orders.map((o) => (o.id === orderId ? upd : o)),
        activity: [logOf(x, 'order.status_changed', 'order', orderId, { number: cur.number, from: cur.status, to: next }), ...s.activity],
      }
    })
    broadcast('orders', restaurantId)
    if (tablesChanged) broadcast('tables', restaurantId)
    return upd
  },

  async createStaffOrder(restaurantId, input) {
    await wait(200)
    const x = access(restaurantId, 'orders.manage')
    const { order, items } = buildOrder(db(), {
      restaurant: x.restaurant, type: input.type, tableId: input.tableId, items: input.items, name: input.customerName, phone: input.customerPhone,
      address: input.deliveryAddress, instructions: input.deliveryInstructions, notes: input.notes, createdBy: x.a.profile.id,
    })
    state().setDb((s) => ({
      ...withNewOrder(s, order, items),
      activity: [logOf(x, 'order.created', 'order', order.id, { number: order.number, type: order.type, total: order.total }), ...s.activity],
    }))
    broadcast('orders', restaurantId, true)
    if (order.table_id) broadcast('tables', restaurantId)
    return order
  },

  async listTables(restaurantId) {
    await wait(120)
    const x = access(restaurantId, 'tables.view', 'tables.manage', 'orders.manage')
    const withOrders = x.perms.includes('orders.view')
    const d = db()
    return d.tables.filter((t) => t.restaurant_id === restaurantId)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      .map((t) => {
        const o = withOrders ? activeOrdersOnTable(d, t.id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0] : undefined
        return { ...t, active_order: o ? { id: o.id, number: o.number, total: o.total, status: o.status, created_at: o.created_at } : null }
      })
  },

  async createTable(restaurantId, input) {
    await wait()
    const x = access(restaurantId, 'tables.manage')
    const name = (input.name ?? '').trim()
    if (name.length < 1 || name.length > 30 || !Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 30) throw new RuleError('invalid_input')
    if (db().tables.some((t) => t.restaurant_id === restaurantId && t.name.toLowerCase() === name.toLowerCase())) throw new RuleError('duplicate_name')
    const t: RestaurantTable = { id: crypto.randomUUID(), restaurant_id: restaurantId, name, capacity: input.capacity, status: 'available', is_active: true, created_at: nowIso() }
    state().setDb((s) => ({ ...s, tables: [...s.tables, t], activity: [logOf(x, 'table.created', 'table', t.id, { name }), ...s.activity] }))
    broadcast('tables', restaurantId)
    return t
  },

  async updateTable(restaurantId, id, patch) {
    await wait()
    const x = access(restaurantId, 'tables.manage')
    const cur = db().tables.find((t) => t.id === id && t.restaurant_id === restaurantId)
    if (!cur) throw new RuleError('not_found')
    const next = { ...cur }
    if (patch.name !== undefined) {
      const name = patch.name.trim()
      if (name.length < 1 || name.length > 30) throw new RuleError('invalid_input')
      if (db().tables.some((t) => t.id !== id && t.restaurant_id === restaurantId && t.name.toLowerCase() === name.toLowerCase())) throw new RuleError('duplicate_name')
      next.name = name
    }
    if (patch.capacity !== undefined) {
      if (!Number.isInteger(patch.capacity) || patch.capacity < 1 || patch.capacity > 30) throw new RuleError('invalid_input')
      next.capacity = patch.capacity
    }
    if (patch.is_active !== undefined) {
      if (!patch.is_active && activeOrdersOnTable(db(), id).length) throw new RuleError('table_has_orders')
      next.is_active = patch.is_active
    }
    state().setDb((s) => ({ ...s, tables: s.tables.map((t) => (t.id === id ? next : t)), activity: [logOf(x, 'table.updated', 'table', id, { name: next.name, fields: Object.keys(patch) }), ...s.activity] }))
    broadcast('tables', restaurantId)
    return next
  },

  async deleteTable(restaurantId, id) {
    await wait()
    const x = access(restaurantId, 'tables.manage')
    const cur = db().tables.find((t) => t.id === id && t.restaurant_id === restaurantId)
    if (!cur) throw new RuleError('not_found')
    if (activeOrdersOnTable(db(), id).length) throw new RuleError('table_has_orders')
    state().setDb((s) => ({ ...s, tables: s.tables.filter((t) => t.id !== id), activity: [logOf(x, 'table.deleted', 'table', id, { name: cur.name }), ...s.activity] }))
    broadcast('tables', restaurantId)
  },

  async setTableStatus(restaurantId, id, status) {
    await wait(100)
    const x = access(restaurantId, 'tables.manage')
    const cur = db().tables.find((t) => t.id === id && t.restaurant_id === restaurantId)
    if (!cur) throw new RuleError('not_found')
    if (!['available', 'occupied', 'reserved', 'cleaning'].includes(status)) throw new RuleError('invalid_input')
    const next = { ...cur, status }
    state().setDb((s) => ({ ...s, tables: s.tables.map((t) => (t.id === id ? next : t)), activity: [logOf(x, 'table.status_changed', 'table', id, { name: cur.name, status }), ...s.activity] }))
    broadcast('tables', restaurantId)
    return next
  },
}
