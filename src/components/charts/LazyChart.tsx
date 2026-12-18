import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import type { ChartProps } from './Chart'

const Chart = lazy(() => import('./Chart'))

/** Recharts is only loaded when a chart is rendered. */
export function LazyChart(props: ChartProps) {
  return (
    <Suspense fallback={<Skeleton className="size-full" />}>
      <Chart {...props} />
    </Suspense>
  )
}
