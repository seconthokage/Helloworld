import { Check, Info, Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { ErrorState } from '@/components/shared/ErrorState'
import { EmptyState } from '@/components/shared/EmptyState'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { Gate } from '@/components/shared/Gate'
import { usePermissions } from '@/features/administrators/hooks'
import { PlanSheet, type PlanTarget } from '@/features/subscriptions/PlanSheet'
import { usePlans, useSavePlan, useSubscriptions } from '@/features/subscriptions/hooks'
import { featureKey } from '@/features/subscriptions/utils'
import type { SubscriptionListItem } from '@/services/types'
import type { Subscription } from '@/types/db'

const DEFAULTS = { tab: 'plans', q: '', plan: 'all', status: 'all' }
const PAGE_SIZE = 10
const SUB_STATUSES: Subscription['status'][] = ['active', 'trialing', 'past_due', 'cancelled']

function PlansTab() {
  const { t, formatMoney, formatNumber } = useT()
  const { data: plans, isLoading, isError, refetch } = usePlans()
  const save = useSavePlan()
  const [target, setTarget] = useState<PlanTarget>(null)
  const manage = usePermissions().can('subscriptions.manage')
  const limit = (n: number | null) => (n === null ? t('sa.plans.unlimited') : formatNumber(n))

  if (isError) return <ErrorState onRetry={() => refetch()} />
  if (isLoading || !plans) {
    return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-96 rounded-xl" />)}</div>
  }
  return (
    <>
      <div className="mb-4 flex items-start gap-2 rounded-lg border p-3 text-sm text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>{t('sa.plans.paymentNote')}</p>
      </div>
      <div className="mb-4 flex justify-end">
        <Gate allowed={manage}><Button onClick={() => setTarget('new')}><Plus /> {t('sa.plans.new')}</Button></Gate>
      </div>
      {plans.length === 0 ? (
        <EmptyState title={t('sa.plans.emptyTitle')} description={t('sa.plans.emptyText')} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => (
            <Card key={p.id} className="px-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold">{p.name}</h3>
                  <div className="text-xs text-muted-foreground">{p.code}</div>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {p.is_active ? t('sa.plans.active') : t('sa.plans.inactive')}
                  <Switch size="sm" checked={p.is_active} disabled={save.isPending} aria-label={t('sa.plans.active')}
                    onCheckedChange={(is_active) => { const { id, ...rest } = p; save.mutate({ id, input: { ...rest, is_active } }) }} />
                </label>
              </div>
              <div><span className="tnum text-2xl font-bold">{formatMoney(p.price_monthly)}</span> <span className="text-sm text-muted-foreground">/ {t('sa.plans.perMonth')}</span></div>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">{t('sa.plans.duration')}</dt><dd className="tnum">{formatNumber(p.duration_days)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{t('sa.plans.max_restaurants')}</dt><dd className="tnum">{limit(p.max_restaurants)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{t('sa.plans.max_employees')}</dt><dd className="tnum">{limit(p.max_employees)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">{t('sa.plans.max_products')}</dt><dd className="tnum">{limit(p.max_products)}</dd></div>
              </dl>
              <ul className="flex-1 space-y-1 text-sm">
                {p.features.map((f) => {
                  const k = featureKey(f)
                  return <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{k ? t(k) : f}</li>
                })}
              </ul>
              <Gate allowed={manage}><Button variant="outline" onClick={() => setTarget(p)}><Pencil /> {t('sa.plans.edit')}</Button></Gate>
            </Card>
          ))}
        </div>
      )}
      <PlanSheet target={target} plans={plans} onClose={() => setTarget(null)} />
    </>
  )
}

function SubscriptionsTab() {
  const { t, formatDate } = useT()
  const { values, page, set, setPage, clear, resetKey } = useListParams(DEFAULTS)
  const plans = usePlans()
  const { data, isLoading, isError, refetch } = useSubscriptions({ search: values.q, planId: values.plan, status: values.status as 'all', page, pageSize: PAGE_SIZE })
  const filtered = values.q !== '' || values.plan !== 'all' || values.status !== 'all'

  const columns: Column<SubscriptionListItem>[] = [
    { key: 'restaurant', header: t('common.restaurant'), cell: (s) => <span className="font-medium">{s.restaurant_name}</span> },
    { key: 'plan', header: t('sa.restaurants.colPlan'), cell: (s) => s.plan_name },
    { key: 'status', header: t('sa.colStatus'), cell: (s) => <StatusBadge status={s.status} /> },
    { key: 'end', header: t('sa.restaurants.periodEnd'), className: 'tnum', cell: (s) => formatDate(s.current_period_end) },
  ]
  return (
    <>
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('sa.subs.searchPlaceholder')}>
        <FilterSelect label={t('sa.filters.plan')} value={values.plan} onChange={(plan) => set({ plan })}
          options={[{ value: 'all', label: t('sa.filters.allPlans') }, ...(plans.data ?? []).map((p) => ({ value: p.id, label: p.name }))]} />
        <FilterSelect label={t('sa.filters.status')} value={values.status} onChange={(status) => set({ status })}
          options={[{ value: 'all', label: t('sa.filters.allStatuses') }, ...SUB_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))]} />
      </DataTableToolbar>
      <DataTable
        columns={columns} rows={data?.items} rowKey={(s) => s.id} isLoading={isLoading} isError={isError} onRetry={() => refetch()}
        filtered={filtered} onClearFilters={() => clear(['tab'])}
        emptyTitle={t('sa.subs.emptyTitle')} emptyDescription={t('sa.subs.emptyText')}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: setPage }}
      />
    </>
  )
}

export default function SubscriptionsPage() {
  const { t } = useT()
  const { values, set } = useListParams(DEFAULTS)
  const tab = values.tab === 'subs' ? 'subs' : 'plans'
  return (
    <>
      <PageHeader title={t('nav.subscriptions')} />
      <Tabs value={tab} onValueChange={(v) => set({ tab: String(v), q: '', plan: 'all', status: 'all' })} className="mb-4">
        <TabsList>
          <TabsTrigger value="plans">{t('sa.subs.tabPlans')}</TabsTrigger>
          <TabsTrigger value="subs">{t('sa.subs.tabSubs')}</TabsTrigger>
        </TabsList>
      </Tabs>
      {tab === 'plans' ? <PlansTab /> : <SubscriptionsTab />}
    </>
  )
}
