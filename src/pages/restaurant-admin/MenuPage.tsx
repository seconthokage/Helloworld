import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { DataTableToolbar } from '@/components/shared/DataTableToolbar'
import { EmptyState } from '@/components/shared/EmptyState'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { Gate } from '@/components/shared/Gate'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useListParams } from '@/hooks/useListParams'
import { useT } from '@/hooks/useT'
import { useCategories, useDeleteProduct, useProducts, useRestaurantPerms, useUpdateProduct } from '@/features/restaurant/hooks'
import { ProductSheet } from '@/features/restaurant/ProductSheet'
import { ProductThumb } from '@/features/restaurant/ProductThumb'
import type { Product } from '@/types/db'

const DEFAULTS = { q: '', cat: 'all', status: 'all', sort: 'name', dir: 'asc' }

export default function MenuPage() {
  const { t, formatMoney } = useT()
  const { can } = useRestaurantPerms()
  const manage = can('menu.manage')
  const { values, set, clear, resetKey, isFiltered } = useListParams(DEFAULTS)
  const products = useProducts()
  const cats = useCategories()
  const toggle = useUpdateProduct(true)
  const del = useDeleteProduct()
  const [sheet, setSheet] = useState<{ product: Product | null } | null>(null)
  const [confirm, setConfirm] = useState<Product | null>(null)

  const catName = useMemo(() => new Map((cats.data ?? []).map((c) => [c.id, c.name])), [cats.data])
  const rows = useMemo(() => {
    const s = values.q.trim().toLowerCase()
    const k = values.dir === 'asc' ? 1 : -1
    return (products.data ?? [])
      .filter((p) => (!s || p.name.toLowerCase().includes(s)) && (values.cat === 'all' || p.category_id === values.cat)
        && (values.status === 'all' || (values.status === 'available') === p.is_available))
      .sort((a, b) => k * (values.sort === 'price' ? a.price - b.price : a.name.localeCompare(b.name)))
  }, [products.data, values])

  const head = (
    <PageHeader title={t('rnav.menu')} actions={
      <Gate allowed={manage}><Button disabled={!cats.data?.length} onClick={() => setSheet({ product: null })}><Plus /> {t('r.menu.add')}</Button></Gate>
    } />
  )
  const error = products.error ?? cats.error
  if (error) return <>{head}<QueryError error={error} onRetry={() => { products.refetch(); cats.refetch() }} /></>
  if (cats.data && cats.data.length === 0) {
    return (
      <>{head}
        <EmptyState icon={Tags} title={t('r.menu.noCategoriesTitle')} description={t('r.menu.noCategoriesText')}
          action={<Link to="/dashboard/categories" className={buttonVariants()}>{t('r.menu.goCategories')}</Link>} />
      </>
    )
  }

  const columns: Column<Product>[] = [
    {
      key: 'name', header: t('r.menu.colName'), sortKey: 'name',
      cell: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          <ProductThumb url={p.image_url} />
          <div className="min-w-0">
            <div className="truncate font-medium">{p.name}</div>
            {p.is_popular && <Badge variant="outline" className="mt-0.5">{t('r.menu.popular')}</Badge>}
          </div>
        </div>
      ),
    },
    { key: 'category', header: t('r.menu.colCategory'), cell: (p) => catName.get(p.category_id) ?? '—' },
    { key: 'price', header: t('r.menu.colPrice'), sortKey: 'price', className: 'tnum', cell: (p) => formatMoney(p.price) },
    {
      key: 'status', header: t('r.menu.colStatus'),
      cell: (p) => (
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={p.is_available} disabled={!manage || toggle.isPending} aria-label={t('r.menu.toggle', { name: p.name })}
            onCheckedChange={(v) => toggle.mutate({ id: p.id, patch: { is_available: v } })} />
          <span>{p.is_available ? t('r.menu.available') : t('r.menu.unavailable')}</span>
        </label>
      ),
    },
  ]

  return (
    <>
      {head}
      <DataTableToolbar key={resetKey} defaultValue={values.q} onSearchChange={(q) => set({ q })} placeholder={t('r.menu.search')}>
        <FilterSelect label={t('r.menu.colCategory')} value={values.cat} onChange={(cat) => set({ cat })}
          options={[{ value: 'all', label: t('r.menu.allCategories') }, ...(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
        <FilterSelect label={t('r.menu.colStatus')} value={values.status} onChange={(status) => set({ status })}
          options={[{ value: 'all', label: t('r.menu.allStatuses') }, { value: 'available', label: t('r.menu.available') }, { value: 'unavailable', label: t('r.menu.unavailable') }]} />
      </DataTableToolbar>
      <DataTable
        columns={columns} rows={products.isLoading || cats.isLoading ? undefined : rows} rowKey={(p) => p.id} isLoading={products.isLoading || cats.isLoading} isError={false} onRetry={() => products.refetch()}
        sort={{ key: values.sort, dir: values.dir as 'asc' }} onSort={(s) => set({ sort: s.key, dir: s.dir })}
        filtered={isFiltered} onClearFilters={() => clear()}
        emptyTitle={t('r.menu.emptyTitle')} emptyDescription={t('r.menu.emptyText')}
        emptyAction={manage ? <Button onClick={() => setSheet({ product: null })}><Plus /> {t('r.menu.add')}</Button> : undefined}
        actions={(p) => (
          <div className="flex items-center">
            <Button variant="ghost" size="icon" disabled={!manage} aria-label={`${p.name}: ${t('r.edit')}`} onClick={() => setSheet({ product: p })}><Pencil /></Button>
            <Button variant="ghost" size="icon" disabled={!manage} aria-label={`${p.name}: ${t('r.delete')}`} onClick={() => setConfirm(p)}><Trash2 /></Button>
          </div>
        )}
      />
      <ProductSheet open={!!sheet} product={sheet?.product ?? null} categories={cats.data ?? []} onClose={() => setSheet(null)} />
      <ConfirmDialog
        open={!!confirm} onOpenChange={(o) => { if (!o) setConfirm(null) }} destructive
        title={t('r.menu.deleteTitle', { name: confirm?.name ?? '' })} description={t('r.menu.deleteText')} confirmLabel={t('r.delete')}
        onConfirm={() => del.mutateAsync(confirm!.id)}
      />
    </>
  )
}
