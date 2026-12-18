import { Link } from 'react-router-dom'
import { CheckCircle2, ChefHat, Clock, ShoppingBag, Table2, Wallet } from 'lucide-react'
import { LazyChart } from '@/components/charts/LazyChart'
import { ChartCard } from '@/components/shared/ChartCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { StatCard } from '@/components/shared/StatCard'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useChartData } from '@/hooks/useChartData'
import { useT } from '@/hooks/useT'
import { useDashboard } from '@/features/restaurant/hooks'
import { OrderStatusBadge } from '@/features/restaurant/OrderStatusBadge'
import { ProductThumb } from '@/features/restaurant/ProductThumb'

export default function DashboardPage() {
  const { t, formatMoney, formatNumber, formatDate } = useT()
  const { rows, table } = useChartData()
  const { data, isLoading, error, refetch } = useDashboard()
  const head = <PageHeader title={t('rnav.dashboard')} />

  if (error) return <>{head}<QueryError error={error} onRetry={() => refetch()} /></>
  if (isLoading || !data) {
    return (
      <>
        {head}
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </>
    )
  }
  const { today } = data
  return (
    <>
      {head}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {today.revenue !== null && <StatCard label={t('r.dash.revenueToday')} value={formatMoney(today.revenue)} icon={Wallet} />}
          <StatCard label={t('r.dash.ordersToday')} value={formatNumber(today.orders)} icon={ShoppingBag} />
          <StatCard label={t('r.dash.pending')} value={formatNumber(today.pending)} icon={Clock} />
          <StatCard label={t('r.dash.preparing')} value={formatNumber(today.preparing)} icon={ChefHat} />
          <StatCard label={t('r.dash.completed')} value={formatNumber(today.completed)} icon={CheckCircle2} />
        </div>

        {data.revenueSeries && (
          <ChartCard title={t('r.dash.revenue14')} table={table(data.revenueSeries, [t('r.dash.colDate'), t('r.dash.revenueLabel')], formatMoney)}>
            <LazyChart kind="area" data={rows(data.revenueSeries)} series={[{ key: 'value', label: t('r.dash.revenueLabel') }]} format={formatMoney} ariaLabel={t('r.dash.revenue14')} />
          </ChartCard>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="px-4">
            <h2 className="text-base font-semibold">{t('r.dash.popular')}</h2>
            {data.popular.length === 0 ? (
              <EmptyState title={t('r.dash.popularEmpty')} description={t('r.dash.popularEmptyText')} />
            ) : (
              <ul className="divide-y">
                {data.popular.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <ProductThumb url={p.image_url} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{p.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{p.category_name}</div>
                    </div>
                    <div className="tnum text-sm font-semibold">{formatMoney(p.price)}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="px-4">
            <h2 className="text-base font-semibold">{t('r.dash.recent')}</h2>
            {data.recent.length === 0 ? (
              <EmptyState title={t('r.dash.recentEmpty')} />
            ) : (
              <ul className="divide-y">
                {data.recent.map((o) => (
                  <li key={o.id}><Link to={`/dashboard/orders?open=${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/50">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{t('r.dash.orderNo', { id: `#${o.number}` })}</div>
                      <div className="truncate text-xs text-muted-foreground">{t(`r.dash.orderType.${o.type}`)} · {formatDate(o.created_at, true)}</div>
                    </div>
                    <OrderStatusBadge status={o.status} />
                    <div className="tnum w-28 text-right text-sm font-semibold">{formatMoney(o.total)}</div>
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="flex-row items-center gap-3 px-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Table2 className="size-4" aria-hidden /></span>
          <div>
            <h2 className="text-sm font-semibold">{t('r.dash.tables')}</h2>
            <p className="tnum text-sm text-muted-foreground">{t('r.dash.tablesText', { occupied: data.tables.occupied, total: data.tables.total })}</p>
          </div>
        </Card>
      </div>
    </>
  )
}
