import { useMemo, useState } from 'react'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { OrderStatusBadge } from '@/features/restaurant/OrderStatusBadge'
import { useCustomer, useCustomers } from '@/features/restaurant/hooks'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import type { Customer } from '@/types/db'

const DEFAULTS = { q: '', sort: 'spent', dir: 'desc' }

function CustomerSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t, formatMoney, formatNumber, formatDate } = useT()
  const { data, isLoading, isError, refetch } = useCustomer(id)
  const c = data?.customer
  return (
    <Sheet open={!!id} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{c?.name ?? t('rnav.customers')}</SheetTitle>
          <SheetDescription>{c?.phone ?? ''}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
          {isError && <ErrorState onRetry={() => refetch()} />}
          {isLoading && <Skeleton className="h-40 w-full rounded-xl" aria-busy="true" />}
          {data && c && (
            <>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <div><dt className="text-xs text-muted-foreground">{t('r.cust.colOrders')}</dt><dd className="tnum font-semibold">{formatNumber(c.orders_count)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t('r.cust.colSpent')}</dt><dd className="tnum font-semibold">{formatMoney(c.total_spent)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">{t('r.cust.colLast')}</dt><dd className="tnum font-semibold">{c.last_order_at ? formatDate(c.last_order_at) : t('r.cust.never')}</dd></div>
              </dl>
              <h3 className="text-sm font-semibold">{t('r.cust.history')}</h3>
              {data.orders.length === 0 ? <p className="text-sm text-muted-foreground">{t('r.cust.noOrders')}</p> : (
                <ul className="divide-y">
                  {data.orders.map((o) => (
                    <li key={o.id} className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{t('r.dash.orderNo', { id: `#${o.number}` })}</div>
                        <div className="truncate text-xs text-muted-foreground">{t(`r.dash.orderType.${o.type}`)} · {formatDate(o.created_at, true)}</div>
                      </div>
                      <OrderStatusBadge status={o.status} />
                      <div className="tnum text-sm font-semibold">{formatMoney(o.total)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export default function CustomersPage() {
  const { t, formatMoney, formatNumber, formatDate } = useT()
  const { data, isLoading, error, refetch } = useCustomers()
  const { values, set, clear, resetKey, isFiltered } = useListParams(DEFAULTS)
  const [open, setOpen] = useState<string | null>(null)

  const rows = useMemo(() => {
    const s = values.q.trim().toLowerCase()
    const k = values.dir === 'asc' ? 1 : -1
    const val = (c: Customer) => (values.sort === 'orders' ? c.orders_count : values.sort === 'last' ? new Date(c.last_order_at ?? 0).getTime() : c.total_spent)
    return (data ?? []).filter((c) => !s || c.name.toLowerCase().includes(s) || c.phone.includes(s)).sort((a, b) => k * (val(a) - val(b)))
  }, [data, values])

  const head = <PageHeader title={t('rnav.customers')} />
  if (error) return <>{head}<QueryError error={error} onRetry={() => refetch()} /></>

  const columns: Column<Customer>[] = [
    { key: 'name', header: t('r.cust.colName'), cell: (c) => <span className="font-medium">{c.name}</span> },
    { key: 'phone', header: t('r.cust.colPhone'), className: 'tnum', cell: (c) => c.phone },
    { key: 'orders', header: t('r.cust.colOrders'), sortKey: 'orders', className: 'tnum', cell: (c) => formatNumber(c.orders_count) },
    { key: 'spent', header: t('r.cust.colSpent'), sortKey: 'spent', className: 'tnum', cell: (c) => formatMoney(c.total_spent) },
    { key: 'last', header: t('r.cust.colLast'), sortKey: 'last', className: 'tnum', cell: (c) => (c.last_order_at ? formatDate(c.last_order_at) : t('r.cust.never')) },
  ]
  return (
    <>
      {head}
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('r.cust.search')} />
      <DataTable
        columns={columns} rows={isLoading ? undefined : rows} rowKey={(c) => c.id} isLoading={isLoading} isError={false} onRetry={() => refetch()}
        sort={{ key: values.sort, dir: values.dir as 'asc' }} onSort={(s) => set({ sort: s.key, dir: s.dir })}
        onRowClick={(c) => setOpen(c.id)} rowLabel={(c) => c.name}
        filtered={isFiltered} onClearFilters={() => clear()}
        emptyTitle={t('r.cust.emptyTitle')} emptyDescription={t('r.cust.emptyText')}
      />
      <CustomerSheet id={open} onClose={() => setOpen(null)} />
    </>
  )
}
