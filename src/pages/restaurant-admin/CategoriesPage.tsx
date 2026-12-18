import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDown, ArrowUp, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { Gate } from '@/components/shared/Gate'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import {
  useCategories, useCreateCategory, useDeleteCategory, useMoveCategory, useProducts, useRestaurantPerms, useUpdateCategory,
} from '@/features/restaurant/hooks'
import { categorySchema } from '@/features/restaurant/schemas'
import type { Category } from '@/types/db'

function NameDialog({ target, onClose }: { target: Category | 'new' | null; onClose: () => void }) {
  const { t } = useT()
  const create = useCreateCategory()
  const update = useUpdateCategory()
  const schema = useMemo(() => categorySchema((c) => t(`r.v.${c}` as TKey)).pick({ name: true }), [t])
  const form = useForm<{ name: string }>({ resolver: zodResolver(schema), values: { name: target && target !== 'new' ? target.name : '' } })
  const pending = create.isPending || update.isPending
  const submit = form.handleSubmit(async (v) => {
    try {
      if (target === 'new') await create.mutateAsync({ name: v.name, is_active: true })
      else if (target) await update.mutateAsync({ id: target.id, patch: { name: v.name } })
      onClose()
    } catch { /* toast shown by the mutation */ }
  })
  return (
    <Dialog open={!!target} onOpenChange={(o) => { if (!o && !pending) onClose() }}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader><DialogTitle>{target === 'new' ? t('r.cats.createTitle') : t('r.cats.renameTitle')}</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">{t('r.cats.name')}</Label>
            <Input id="cat-name" autoFocus autoComplete="off" aria-invalid={!!form.formState.errors.name} {...form.register('name')} />
            {form.formState.errors.name && <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={pending}>{pending ? t('sa.saving') : t('sa.save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function MoveDialog({ cat, others, count, onClose }: { cat: Category | null; others: Category[]; count: number; onClose: () => void }) {
  const { t } = useT()
  const del = useDeleteCategory()
  const [to, setTo] = useState('')
  const target = to || others[0]?.id || ''
  return (
    <Dialog open={!!cat} onOpenChange={(o) => { if (!o && !del.isPending) onClose() }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t('r.cats.blockedTitle', { name: cat?.name ?? '' })}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">{t('r.cats.blockedText')} ({t('r.cats.products', { n: count })})</p>
        {others.length === 0 ? (
          <p className="rounded-lg bg-muted p-3 text-sm">{t('r.cats.noTarget')}</p>
        ) : (
          <div className="space-y-1.5">
            <Label>{t('r.cats.moveTo')}</Label>
            <FilterSelect className="w-full" label={t('r.cats.moveTo')} value={target} onChange={setTo} options={others.map((c) => ({ value: c.id, label: c.name }))} />
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={del.isPending} onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="button" variant="destructive" disabled={!others.length || del.isPending}
            onClick={async () => { try { await del.mutateAsync({ id: cat!.id, moveTo: target }); onClose() } catch { /* toast shown */ } }}>
            {t('r.cats.moveAndDelete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function CategoriesPage() {
  const { t } = useT()
  const { can } = useRestaurantPerms()
  const manage = can('categories.manage')
  const cats = useCategories()
  const products = useProducts()
  const update = useUpdateCategory(true)
  const move = useMoveCategory()
  const del = useDeleteCategory()
  const [edit, setEdit] = useState<Category | 'new' | null>(null)
  const [confirm, setConfirm] = useState<Category | null>(null)
  const [blocked, setBlocked] = useState<Category | null>(null)

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of products.data ?? []) m.set(p.category_id, (m.get(p.category_id) ?? 0) + 1)
    return m
  }, [products.data])

  const head = (
    <PageHeader title={t('rnav.categories')} actions={<Gate allowed={manage}><Button onClick={() => setEdit('new')}><Plus /> {t('r.cats.add')}</Button></Gate>} />
  )
  if (cats.error) return <>{head}<QueryError error={cats.error} onRetry={() => cats.refetch()} /></>
  if (cats.isLoading || !cats.data) return <>{head}<div className="space-y-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div></>
  const list = cats.data

  return (
    <>
      {head}
      {list.length === 0 ? (
        <EmptyState icon={Tags} title={t('r.cats.emptyTitle')} description={t('r.cats.emptyText')} action={manage ? <Button onClick={() => setEdit('new')}><Plus /> {t('r.cats.add')}</Button> : undefined} />
      ) : (
        <ul className="space-y-2">
          {list.map((c, i) => (
            <li key={c.id}>
              <Card className="flex-row flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{t('r.cats.products', { n: counts.get(c.id) ?? 0 })}</div>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={c.is_active} disabled={!manage || update.isPending} aria-label={`${c.name}: ${t('r.cats.active')}`} onCheckedChange={(v) => update.mutate({ id: c.id, patch: { is_active: v } })} />
                  <span className="hidden sm:inline">{t('r.cats.active')}</span>
                </label>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" disabled={!manage || i === 0 || move.isPending} aria-label={`${c.name}: ${t('r.cats.up')}`} onClick={() => move.mutate({ id: c.id, direction: 'up' })}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" disabled={!manage || i === list.length - 1 || move.isPending} aria-label={`${c.name}: ${t('r.cats.down')}`} onClick={() => move.mutate({ id: c.id, direction: 'down' })}><ArrowDown /></Button>
                  <Button variant="ghost" size="icon" disabled={!manage} aria-label={`${c.name}: ${t('r.edit')}`} onClick={() => setEdit(c)}><Pencil /></Button>
                  <Button variant="ghost" size="icon" disabled={!manage} aria-label={`${c.name}: ${t('r.delete')}`} onClick={() => ((counts.get(c.id) ?? 0) > 0 ? setBlocked(c) : setConfirm(c))}><Trash2 /></Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <NameDialog key={typeof edit === 'object' && edit ? edit.id : edit ?? 'x'} target={edit} onClose={() => setEdit(null)} />
      <MoveDialog key={blocked?.id ?? 'x'} cat={blocked} others={list.filter((c) => c.id !== blocked?.id)} count={blocked ? counts.get(blocked.id) ?? 0 : 0} onClose={() => setBlocked(null)} />
      <ConfirmDialog
        open={!!confirm} onOpenChange={(o) => { if (!o) setConfirm(null) }} destructive
        title={t('r.cats.deleteTitle', { name: confirm?.name ?? '' })} description={t('r.cats.deleteText')} confirmLabel={t('r.delete')}
        onConfirm={() => del.mutateAsync({ id: confirm!.id })}
      />
    </>
  )
}
