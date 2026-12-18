import { useCallback } from 'react'
import type { ChartTable } from '@/components/shared/ChartCard'
import { intlLocale } from '@/lib/i18n'
import type { SeriesPoint } from '@/services/types'
import { useT } from './useT'

/** Maps series points to chart rows ({ x, value }) and an accessible table fallback. */
export function useChartData() {
  const { locale, formatNumber } = useT()
  const label = useCallback((date: string) => {
    const loc = intlLocale[locale]
    if (date.length === 7) return new Intl.DateTimeFormat(loc, { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${date}-01T00:00:00Z`))
    return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
  }, [locale])
  const rows = useCallback((points: SeriesPoint[] = []) => points.map((p) => ({ x: label(p.date), value: p.value })), [label])
  const table = useCallback((points: SeriesPoint[] = [], headers: [string, string], fmt: (n: number) => string = formatNumber): ChartTable => ({
    headers,
    rows: points.map((p) => [label(p.date), fmt(p.value)]),
  }), [label, formatNumber])
  return { label, rows, table }
}
