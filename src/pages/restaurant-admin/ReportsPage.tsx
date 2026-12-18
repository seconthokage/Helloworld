import { LazyChart } from '@/components/charts/LazyChart'
import { ChartCard } from '@/components/shared/ChartCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { StatCard } from '@/components/shared/StatCard'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useChartData } from '@/hooks/useChartData'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { useReport } from '@/features/restaurant/hooks'
import type { ReportRange } from '@/services/types'

const RANGES: ReportRange[] = ['7d', '30d', '90d']

function Split({ label, orders, revenue, share }: { label: string; orders: number; revenue: number; share: number }) {
  const { formatMoney, formatNumber } = useT()
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tnum text-muted-foreground">{formatNumber(orders)} · {formatMoney(revenue)} · {Math.round(share)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${label}: ${Math.round(share)}%`}>
        <div className="h-full rounded-full bg-accent" style={{ width: `${share}%` }} />
      </div>
    </div>
  )
}

export default function ReportsPage() {
  const { t, formatMoney, formatNumber } = useT()
  const { rows, table } = useChartData()
  const { values, set } = useListParams({ range: '30d' })
  const range = (RANGES as string[]).includes(values.range) ? (values.range as ReportRange) : '30d'
  const { data, isLoading, error, refetch } = useReport(range)

  const head = (
    <PageHeader title={t('rnav.reports')} actions={
      <Tabs value={range} onValueChange={(v) => set({ range: String(v) })}>
        <TabsList>{RANGES.map((r) => <TabsTrigger key={r} value={r}>{t(`r.rep.r${r}`)}</TabsTrigger>)}</TabsList>
      </Tabs>
    } />
  )
  if (error) return <>{head}<QueryError error={error} onRetry={() => refetch()} /></>
  if (isLoading || !data) return <>{head}<div className="space-y-4" aria-busy="true"><div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div><Skeleton className="h-72 rounded-xl" /></div></>

  const { dine_in: dine, delivery } = data.typeSplit
  const total = dine.orders + delivery.orders
  return (
    <>
      {head}
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label={t('r.rep.revenue')} value={formatMoney(data.revenue)} />
          <StatCard label={t('r.rep.orders')} value={formatNumber(data.orders)} />
          <StatCard label={t('r.rep.average')} value={formatMoney(data.averageOrder)} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title={t('r.rep.revenueDaily')} table={table(data.revenueSeries, [t('r.dash.colDate'), t('r.rep.revenue')], formatMoney)}>
            <LazyChart kind="area" data={rows(data.revenueSeries)} series={[{ key: 'value', label: t('r.rep.revenue') }]} format={formatMoney} ariaLabel={t('r.rep.revenueDaily')} />
          </ChartCard>
          <ChartCard title={t('r.rep.ordersDaily')} table={table(data.ordersSeries, [t('r.dash.colDate'), t('r.rep.orders')])}>
            <LazyChart kind="bar" data={rows(data.ordersSeries)} series={[{ key: 'value', label: t('r.rep.orders') }]} format={formatNumber} ariaLabel={t('r.rep.ordersDaily')} />
          </ChartCard>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="px-4">
            <h2 className="text-base font-semibold">{t('r.rep.topDishes')}</h2>
            {data.topDishes.length === 0 ? <EmptyState title={t('r.rep.empty')} /> : (
              <Table>
                <TableHeader><TableRow><TableHead>{t('r.rep.colDish')}</TableHead><TableHead className="text-right">{t('r.rep.colUnits')}</TableHead><TableHead className="text-right">{t('r.rep.colRevenue')}</TableHead></TableRow></TableHeader>
                <TableBody>
                  {data.topDishes.map((d) => (
                    <TableRow key={d.id}><TableCell className="font-medium">{d.name}</TableCell><TableCell className="tnum text-right">{formatNumber(d.units)}</TableCell><TableCell className="tnum text-right">{formatMoney(d.revenue)}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground">{t('r.rep.demoNote')}</p>
          </Card>
          <Card className="px-4">
            <h2 className="text-base font-semibold">{t('r.rep.split')}</h2>
            {total === 0 ? <EmptyState title={t('r.rep.empty')} /> : (
              <div className="space-y-4 py-2">
                <Split label={t('r.rep.dineIn')} orders={dine.orders} revenue={dine.revenue} share={(dine.orders / total) * 100} />
                <Split label={t('r.rep.delivery')} orders={delivery.orders} revenue={delivery.revenue} share={(delivery.orders / total) * 100} />
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
