import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

/** List state (filters, search, sort, page) kept in the URL so back/refresh preserve it. */
export function useListParams<D extends Record<string, string>>(defaults: D) {
  const [sp, setSp] = useSearchParams()
  const [resetKey, setResetKey] = useState(0)
  const values = Object.fromEntries(Object.keys(defaults).map((k) => [k, sp.get(k) ?? defaults[k]])) as D
  const page = Math.max(1, Number(sp.get('page')) || 1)

  const set = useCallback((patch: Partial<D>, keepPage = false) => {
    setSp((prev) => {
      const next = new URLSearchParams(prev)
      let changed = false
      for (const [k, v] of Object.entries(patch) as [string, string][]) {
        if ((prev.get(k) ?? defaults[k]) === v) continue
        changed = true
        if (v === defaults[k] || v === '') next.delete(k)
        else next.set(k, v)
      }
      if (!changed) return prev
      if (!keepPage) next.delete('page')
      return next
    }, { replace: true })
  }, [setSp, defaults])

  const setPage = useCallback((p: number) => {
    setSp((prev) => {
      const next = new URLSearchParams(prev)
      if (p <= 1) next.delete('page')
      else next.set('page', String(p))
      return next
    }, { replace: true })
  }, [setSp])

  /** Resets everything except the keys listed in `keep` (e.g. the active tab). */
  const clear = useCallback((keep: string[] = []) => {
    setSp((prev) => {
      const next = new URLSearchParams()
      for (const k of keep) if (prev.has(k)) next.set(k, prev.get(k)!)
      return next
    }, { replace: true })
    setResetKey((n) => n + 1)
  }, [setSp])

  const isFiltered = Object.keys(defaults).some((k) => values[k] !== defaults[k])
  return { values, page, set, setPage, clear, resetKey, isFiltered }
}
