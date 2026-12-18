// Demo "realtime": other browser tabs learn about changes through BroadcastChannel (+ the `storage` event as a fallback), then
// rehydrate the persisted demo store and invalidate matching queries. Phase 6 replaces this whole file with Supabase Realtime
// channels filtered by restaurant_id (postgres_changes on orders / restaurant_tables, RLS-protected).
export interface RealtimeEvent { type: 'orders' | 'tables'; restaurantId: string; /** a brand-new order arrived (sound) */ created?: boolean }

const CHANNEL = 'nexora-demo'
export const STORE_KEY = 'nexora-demo-db'
type Listener = (e: RealtimeEvent, remote: boolean) => void
const listeners = new Set<Listener>()
let channel: BroadcastChannel | null = null
let started = false

function ensure() {
  if (started || typeof BroadcastChannel === 'undefined') return
  started = true
  channel = new BroadcastChannel(CHANNEL)
  ;(channel as unknown as { unref?: () => void }).unref?.()
  channel.onmessage = (m: MessageEvent<RealtimeEvent>) => {
    const e = m.data
    if (e && (e.type === 'orders' || e.type === 'tables') && typeof e.restaurantId === 'string') listeners.forEach((l) => l(e, true))
  }
}

/** Called by the demo service after a mutation. Notifies this tab's subscribers and every other tab. */
export function broadcast(type: RealtimeEvent['type'], restaurantId: string, created = false) {
  ensure()
  const e: RealtimeEvent = { type, restaurantId, created }
  listeners.forEach((l) => l(e, false))
  channel?.postMessage(e)
}

/** Subscribes to events of ONE restaurant (events of other tenants are filtered out). Returns the unsubscribe function. */
export function subscribeRealtime(restaurantId: string, fn: (e: RealtimeEvent, remote: boolean) => void): () => void {
  ensure()
  const l: Listener = (e, remote) => { if (e.restaurantId === restaurantId) fn(e, remote) }
  listeners.add(l)
  return () => { listeners.delete(l) }
}

// ---- new-order sound (respects browser autoplay: only after the first user interaction) ----
let interacted = false
let ctx: AudioContext | null = null
if (typeof window !== 'undefined') {
  const mark = () => { interacted = true; window.removeEventListener('pointerdown', mark); window.removeEventListener('keydown', mark) }
  window.addEventListener('pointerdown', mark)
  window.addEventListener('keydown', mark)
}

export function playOrderBeep() {
  if (!interacted || typeof AudioContext === 'undefined') return
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const now = ctx.currentTime
    ;[880, 1175].forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, now + i * 0.16)
      g.gain.exponentialRampToValueAtTime(0.2, now + i * 0.16 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.14)
      o.connect(g).connect(ctx!.destination)
      o.start(now + i * 0.16)
      o.stop(now + i * 0.16 + 0.15)
    })
  } catch { /* audio not available */ }
}
