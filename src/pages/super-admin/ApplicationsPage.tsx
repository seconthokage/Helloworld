import { useState, type ReactNode } from 'react'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { useApplicationCounts, useApplications, useApproveApplication, useRejectApplication } from '@/features/applications/hooks'
import type { RestaurantApplication } from '@/types/db'

const DEFAULTS = { tab: 'pending', q: '' }
const PAGE_SIZE = 10
const TABS = ['pending', 'approved', 'rejected'] as const

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b py-2 text-sm last:border-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words">{children || '—'}</dd>
    </div>
  )
}

export default function ApplicationsPage() {
  const { t, formatNumber, formatDate } = useT()
  const { values, page, set, setPage, clear, resetKey, isFiltered } = useListParams(DEFAULTS)
  const tab = (TABS as readonly string[]).includes(values.tab) ? (values.tab as (typeof TABS)[number]) : 'pending'
  const [selected, setSelected] = useState<RestaurantApplication | null>(null)
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null)
  const counts = useApplicationCounts()
  const { data, isLoading, isError, refetch } = useApplications({ status: tab, search: values.q, page, pageSize: PAGE_SIZE })
  const approve = useApproveApplication()
  const reject = useRejectApplication()

  const columns: Column<RestaurantApplication>[] = [
    { key: 'name', header: t('sa.applications.colRestaurant'), cell: (a) => <div className="min-w-0"><div className="truncate font-medium">{a.restaurant_name}</div><div className="truncate text-xs text-muted-foreground">{a.email}</div></div> },
    { key: 'owner', header: t('sa.restaurants.colOwner'), cell: (a) => a.owner_name },
    { key: 'city', header: t('sa.applications.city'), cell: (a) => a.city },
    { key: 'category', header: t('sa.restaurants.colCategory'), cell: (a) => a.category },
    { key: 'created', header: t('sa.applications.submitted'), className: 'tnum', cell: (a) => formatDate(a.created_at) },
    ...(tab === 'pending' ? [] : [{ key: 'reviewed', header: t('sa.applications.reviewed'), className: 'tnum', cell: (a: RestaurantApplication) => (a.reviewed_at ? formatDate(a.reviewed_at) : '—') }]),
  ]

  const close = () => { setSelected(null); setConfirm(null) }

  return (
    <>
      <PageHeader title={t('nav.applications')} />
      <Tabs value={tab} onValueChange={(v) => set({ tab: String(v) })} className="mb-4">
        <TabsList>
          {TABS.map((s) => (
            <TabsTrigger key={s} value={s}>
              {t(`status.${s}`)} <span className="tnum text-xs text-muted-foreground">{counts.data ? formatNumber(counts.data[s]) : '·'}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('sa.applications.searchPlaceholder')} />
      <DataTable
        columns={columns} rows={data?.items} rowKey={(a) => a.id} isLoading={isLoading} isError={isError} onRetry={() => refetch()}
        onRowClick={setSelected} rowLabel={(a) => a.restaurant_name}
        filtered={isFiltered && values.q !== ''} onClearFilters={() => clear(['tab'])}
        emptyTitle={t(`sa.applications.empty_${tab}`)} emptyDescription={t('sa.applications.emptyText')}
        pagination={{ page, pageSize: PAGE_SIZE, total: data?.total ?? 0, onPageChange: setPage }}
      />

      <Sheet open={!!selected} onOpenChange={(o) => { if (!o) close() }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.restaurant_name}</SheetTitle>
                <SheetDescription>{t('sa.applications.details')}</SheetDescription>
              </SheetHeader>
              <dl className="px-4">
                <Field label={t('sa.colStatus')}><StatusBadge status={selected.status} /></Field>
                <Field label={t('sa.restaurants.colOwner')}>{selected.owner_name}</Field>
                <Field label={t('sa.applications.email')}>{selected.email}</Field>
                <Field label={t('sa.restaurants.phone')}><span className="tnum">{selected.phone}</span></Field>
                <Field label={t('sa.applications.city')}>{selected.city}</Field>
                <Field label={t('sa.restaurants.address')}>{selected.address}</Field>
                <Field label={t('sa.restaurants.colCategory')}>{selected.category}</Field>
                <Field label={t('sa.applications.message')}>{selected.message}</Field>
                <Field label={t('sa.applications.submitted')}><span className="tnum">{formatDate(selected.created_at, true)}</span></Field>
                {selected.reviewed_at && <Field label={t('sa.applications.reviewed')}><span className="tnum">{formatDate(selected.reviewed_at, true)}</span></Field>}
                {selected.rejection_reason && <Field label={t('sa.applications.rejectionReason')}>{selected.rejection_reason}</Field>}
              </dl>
              {selected.status === 'pending' && (
                <SheetFooter>
                  <Button onClick={() => setConfirm('approve')}>{t('sa.applications.approve')}</Button>
                  <Button variant="outline" onClick={() => setConfirm('reject')}>{t('sa.applications.reject')}</Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirm === 'approve'} onOpenChange={(o) => !o && setConfirm(null)}
        title={t('sa.applications.approveTitle', { name: selected?.restaurant_name ?? '' })} description={t('sa.applications.approveText')}
        confirmLabel={t('sa.applications.approve')}
        onConfirm={async () => { await approve.mutateAsync(selected!.id); close() }}
      />
      <ConfirmDialog
        open={confirm === 'reject'} onOpenChange={(o) => !o && setConfirm(null)} destructive requireReason
        title={t('sa.applications.rejectTitle', { name: selected?.restaurant_name ?? '' })} description={t('sa.applications.rejectText')}
        confirmLabel={t('sa.applications.reject')}
        onConfirm={async (reason) => { await reject.mutateAsync({ id: selected!.id, reason }); close() }}
      />
    </>
  )
}
