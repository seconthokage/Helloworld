import { AlertCircle, ClipboardList, FileText, Receipt, Store, Users, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LazyChart } from '@/components/charts/LazyChart'
import { ChartCard } from '@/components/shared/ChartCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatCard } from '@/components/shared/StatCard'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useChartData } from '@/hooks/useChartData'
import { useT } from '@/hooks/useT'
import { useActionLabel } from '@/features/activity/ActivityLabel'
import { entityName } from '@/features/activity/utils'
import { useOverview } from '@/features/overview/hooks'
import { RestaurantAvatar } from '@/features/restaurants/RestaurantAvatar'
import { StatusBadge } from '@/components/shared/StatusBadge'

export default function OverviewPage() {
  const { t, formatNumber, formatMoney, formatDate } = useT()
  const { rows, table } = useChartData()
  const actionLabel = useActionLabel()
  const { data, isLoading, isError, refetch } = useOverview()

  return (
    <>
      <PageHeader title={t('nav.overview')} />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <OverviewSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Store} label={t('sa.overview.totalRestaurants')} value={formatNumber(data.restaurants.total)} />
            <StatCard icon={Store} label={t('sa.overview.activeRestaurants')} value={formatNumber(data.restaurants.active)} />
            <StatCard icon={FileText} label={t('sa.overview.pendingApplications')} value={formatNumber(data.pendingApplications)} />
            <StatCard icon={AlertCircle} label={t('sa.overview.suspendedRestaurants')} value={formatNumber(data.restaurants.suspended)} />
            <StatCard icon={Users} label={t('sa.overview.totalUsers')} value={formatNumber(data.users)} />
            <StatCard icon={ClipboardList} label={t('sa.overview.totalOrders')} value={formatNumber(data.totalOrders)} />
            <StatCard icon={Wallet} label={t('sa.overview.revenueMonth')} value={formatMoney(data.revenueMonth)} delta={t('sa.overview.revenueHint')} />
            <StatCard
              icon={Receipt}
              label={t('sa.overview.subsByPlan')}
              value={formatNumber(data.plansBreakdown.reduce((s, p) => s + p.count, 0))}
              delta={data.plansBreakdown.map((p) => `${p.name} ${formatNumber(p.count)}`).join(' · ')}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title={t('sa.overview.restaurantGrowth')} table={table(data.restaurantGrowth, [t('sa.chart.month'), t('sa.chart.restaurants')])}>
              <LazyChart kind="area" data={rows(data.restaurantGrowth)} series={[{ key: 'value', label: t('sa.chart.restaurants') }]} format={formatNumber} ariaLabel={t('sa.overview.restaurantGrowth')} />
            </ChartCard>
            <ChartCard title={t('sa.overview.orderGrowth')} table={table(data.ordersMonthly, [t('sa.chart.month'), t('sa.chart.orders')])}>
              <LazyChart kind="bar" data={rows(data.ordersMonthly)} series={[{ key: 'value', label: t('sa.chart.orders') }]} format={formatNumber} ariaLabel={t('sa.overview.orderGrowth')} />
            </ChartCard>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="px-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{t('sa.overview.recentActivity')}</h2>
                <Link to="/platform/activity" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">{t('sa.overview.viewAll')}</Link>
              </div>
              {data.recentActivity.length === 0 ? (
                <EmptyState title={t('sa.activity.emptyTitle')} description={t('sa.activity.emptyText')} />
              ) : (
                <ul className="divide-y">
                  {data.recentActivity.map((a) => (
                    <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{actionLabel(a.action)}{entityName(a) && `: ${entityName(a)}`}</div>
                        <div className="truncate text-muted-foreground">{a.actor_name}</div>
                      </div>
                      <time dateTime={a.created_at} className="tnum shrink-0 text-xs text-muted-foreground">{formatDate(a.created_at, true)}</time>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="px-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{t('sa.overview.recentRestaurants')}</h2>
                <Link to="/platform/restaurants" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">{t('sa.overview.viewAll')}</Link>
              </div>
              {data.recentRestaurants.length === 0 ? (
                <EmptyState title={t('sa.restaurants.emptyTitle')} description={t('sa.restaurants.emptyText')} />
              ) : (
                <ul className="divide-y">
                  {data.recentRestaurants.map((r) => (
                    <li key={r.id}>
                      <Link to={`/platform/restaurants/${r.id}`} className="flex items-center gap-3 py-2.5 hover:bg-white/5">
                        <RestaurantAvatar restaurant={r} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{r.name}</div>
                          <div className="tnum text-xs text-muted-foreground">{formatDate(r.created_at)}</div>
                        </div>
                        <StatusBadge status={r.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-[340px] rounded-xl" />
        <Skeleton className="h-[340px] rounded-xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  )
}
