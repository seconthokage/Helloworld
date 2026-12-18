import { useNavigate, useSearchParams } from 'react-router-dom'
import { LazyChart } from '@/components/charts/LazyChart'
import { ChartCard } from '@/components/shared/ChartCard'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { parseRange, RangeTabs } from '@/components/shared/RangeTabs'
import { Skeleton } from '@/components/ui/skeleton'
import { useChartData } from '@/hooks/useChartData'
import { useT } from '@/hooks/useT'
import { usePlatformAnalytics } from '@/features/analytics/hooks'
import type { PlatformAnalytics } from '@/services/types'

const STATUS_COLORS = { active: '#35A879', pending: '#7AA2D6', suspended: '#E05252', rejected: '#A1A1AA' } as const

type Top = PlatformAnalytics['topRestaurants'][number]

export default function AnalyticsPage() {
  const { t, formatNumber, formatMoney } = useT()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const range = parseRange(sp.get('range'))
  const { rows, table } = useChartData()
  const { data, isError, refetch } = usePlatformAnalytics(range)

  const columns: Column<Top>[] = [
    { key: 'name', header: t('common.restaurant'), cell: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'orders', header: t('sa.restaurants.colOrders'), className: 'tnum', cell: (r) => formatNumber(r.orders) },
    { key: 'gmv', header: t('sa.analytics.gmv'), className: 'tnum', cell: (r) => formatMoney(r.revenue) },
  ]

  return (
    <>
      <PageHeader title={t('nav.analytics')} actions={<RangeTabs value={range} onChange={(r) => setSp(r === '30d' ? {} : { range: r }, { replace: true })} />} />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data ? (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true">
          <Skeleton className="h-[340px] rounded-xl lg:col-span-2" />
          <Skeleton className="h-[340px] rounded-xl" /><Skeleton className="h-[340px] rounded-xl" />
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <ChartCard title={t('sa.analytics.ordersOverTime')} table={table(data.ordersSeries, [t('sa.chart.date'), t('sa.chart.orders')])}>
              <LazyChart kind="bar" data={rows(data.ordersSeries)} series={[{ key: 'value', label: t('sa.chart.orders') }]} format={formatNumber} ariaLabel={t('sa.analytics.ordersOverTime')} />
            </ChartCard>
          </div>
          <ChartCard
            title={t('sa.analytics.byStatus')}
            table={{ headers: [t('sa.colStatus'), t('sa.chart.restaurants')], rows: data.restaurantsByStatus.map((s) => [t(`status.${s.status}`), formatNumber(s.count)]) }}
          >
            <LazyChart kind="hbar" data={data.restaurantsByStatus.map((s) => ({ x: t(`status.${s.status}`), value: s.count }))}
              colors={data.restaurantsByStatus.map((s) => STATUS_COLORS[s.status])} series={[{ key: 'value', label: t('sa.chart.restaurants') }]} format={formatNumber} ariaLabel={t('sa.analytics.byStatus')} />
          </ChartCard>
          <ChartCard
            title={t('sa.analytics.byType')}
            table={{ headers: [t('sa.analytics.type'), t('sa.chart.orders')], rows: data.ordersByType.map((o) => [t(`sa.analytics.${o.type}`), formatNumber(o.count)]) }}
          >
            <LazyChart kind="hbar" data={data.ordersByType.map((o) => ({ x: t(`sa.analytics.${o.type}`), value: o.count }))}
              series={[{ key: 'value', label: t('sa.chart.orders') }]} format={formatNumber} ariaLabel={t('sa.analytics.byType')} />
          </ChartCard>
          <div className="lg:col-span-2">
            <h2 className="mb-3 text-base font-semibold">{t('sa.analytics.top')}</h2>
            <DataTable
              columns={columns} rows={data.topRestaurants} rowKey={(r) => r.restaurant_id} isLoading={false} isError={false} onRetry={() => refetch()}
              onRowClick={(r) => nav(`/platform/restaurants/${r.restaurant_id}`)} rowLabel={(r) => r.name}
              filtered={false} onClearFilters={() => undefined}
              emptyTitle={t('sa.analytics.topEmptyTitle')} emptyDescription={t('sa.analytics.topEmptyText')}
            />
          </div>
        </div>
      )}
    </>
  )
}
