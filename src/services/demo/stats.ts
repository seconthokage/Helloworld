import type { DayStat } from '@/types/db'
import { addToDay, emptyDay } from './orders'
import type { DemoDb } from './seed'

export interface DayRow {
  restaurant_id: string
  date: string
  /** orders not cancelled */ n: number
  done: number
  rev: number
  dineN: number
  delN: number
  dineDone: number
  delDone: number
  dineRev: number
  delRev: number
}

const toRow = (restaurant_id: string, date: string, s: DayStat): DayRow => ({
  restaurant_id, date, n: s[0], done: s[1], rev: s[2], dineN: s[3], delN: s[4], dineDone: s[5], delDone: s[6], dineRev: s[7], delRev: s[8],
})

/** Single source for every chart / KPI: compact daily_stats (older days) + full orders (last 30 days), per restaurant per UTC day. */
export function dayRows(d: Pick<DemoDb, 'daily_stats' | 'orders'>, restaurantId?: string): DayRow[] {
  const out: DayRow[] = []
  for (const [rid, days] of Object.entries(d.daily_stats)) {
    if (restaurantId && rid !== restaurantId) continue
    for (const [date, s] of Object.entries(days)) out.push(toRow(rid, date, s))
  }
  const live = new Map<string, DayStat>()
  for (const o of d.orders) {
    if (restaurantId && o.restaurant_id !== restaurantId) continue
    const k = `${o.restaurant_id}|${o.created_at.slice(0, 10)}`
    addToDay(live.get(k) ?? live.set(k, emptyDay()).get(k)!, o.type, o.status, o.total)
  }
  for (const [k, s] of live) {
    const [rid, date] = k.split('|')
    out.push(toRow(rid, date, s))
  }
  return out
}
