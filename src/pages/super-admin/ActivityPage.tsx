import { useState } from 'react'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { PageHeader } from '@/components/shared/PageHeader'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { useActionLabel } from '@/features/activity/ActivityLabel'
import { useActivity } from '@/features/activity/hooks'
import { ACTIVITY_ACTIONS, entityName, safeMetadata } from '@/features/activity/utils'
import type { ActivityListItem, ActivityPeriod } from '@/services/types'

const DEFAULTS = { q: '', action: 'all', period: 'all' }
const PAGE_SIZE = 10
const PERIODS: ActivityPeriod[] = ['all', 'today', '7d', '30d']

export default function ActivityPage() {
  const { t, formatDate } = useT()
  const actionLabel = useActionLabel()
  const { values, page, set, setPage, clear, resetKey, isFiltered } = useListParams(DEFAULTS)
  const [selected, setSelected] = useState<ActivityListItem | null>(null)
  const { data, isLoading, isError, refetch } = useActivity({ search: values.q, action: values.action, period: values.period as ActivityPeriod, page, pageSize: PAGE_SIZE })

  const entityLabel = (a: ActivityListItem) => [t(`sa.activity.entity_${a.entity_type}` as 'sa.activity.entity_restaurant'), entityName(a)].filter(Boolean).join(': ')

  const columns: Column<ActivityListItem>[] = [
    { key: 'time', header: t('sa.activity.colTime'), className: 'tnum whitespace-nowrap', cell: (a) => formatDate(a.created_at, true) },
    { key: 'actor', header: t('sa.activity.colActor'), cell: (a) => a.actor_name },
    { key: 'action', header: t('sa.activity.colAction'), cell: (a) => <span className="font-medium">{actionLabel(a.action)}</span> },
    { key: 'entity', header: t('sa.activity.colEntity'), cell: (a) => entityLabel(a) },
    { key: 'restaurant', header: t('common.restaurant'), cell: (a) => a.restaurant_name ?? '—' },
  ]
  const meta = selected ? safeMetadata(selected.metadata) : []

  return (
    <>
      <PageHeader title={t('nav.activity')} />
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('sa.activity.searchPlaceholder')}>
        <FilterSelect label={t('sa.activity.colAction')} value={values.action} onChange={(action) => set({ action })} className="w-full sm:w-56"
          options={[{ value: 'all', label: t('sa.activity.allActions') }, ...ACTIVITY_ACTIONS.map((a) => ({ value: a, label: actionLabel(a) }))]} />
        <FilterSelect label={t('sa.activity.period')} value={values.period} onChange={(period) => set({ period })}
          options={PERIODS.map((p) => ({ value: p, label: t(`sa.activity.period_${p}` as 'sa.activity.period_all') }))} />
      </DataTableToolbar>
      <DataTable
        columns={columns} rows={data?.items} rowKey={(a) => a.id} isLoading={isLoading} isError={isError} onRetry={() => refetch()}
        onRowClick={setSelected} rowLabel={(a) => actionLabel(a.action)}
        filtered={isFiltered} onClearFilters={() => clear()}
        emptyTitle={t('sa.activity.emptyTitle')} emptyDescription={t('sa.activity.emptyText')}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: setPage }}
      />
      <Sheet open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null) }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{actionLabel(selected.action)}</SheetTitle>
                <SheetDescription>{selected.actor_name} · {formatDate(selected.created_at, true)}</SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <h3 className="mb-1 text-sm font-medium">{t('sa.activity.details')}</h3>
                {meta.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('sa.activity.noDetails')}</p>
                ) : (
                  <dl>
                    {meta.map(([k, v]) => (
                      <div key={k} className="border-b py-2 text-sm last:border-0">
                        <dt className="text-xs text-muted-foreground">{k}</dt>
                        <dd className="break-words">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
