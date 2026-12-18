import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useT } from '@/hooks/useT'
import type { RestaurantTable } from '@/types/db'
import { useCreateTable, useUpdateTable } from './hooks'

type FV = { name: string; capacity: number }

export function TableSheet({ target, onClose }: { target: RestaurantTable | 'new' | null; onClose: () => void }) {
  const { t } = useT()
  const create = useCreateTable()
  const update = useUpdateTable()
  const schema = useMemo(() => z.object({
    name: z.string().trim().min(1, t('o.v.tableName')).max(30, t('o.v.tableName')),
    capacity: z.number({ error: t('o.v.capacity') }).int(t('o.v.capacity')).min(1, t('o.v.capacity')).max(30, t('o.v.capacity')),
  }), [t])
  const form = useForm<FV>({ resolver: zodResolver(schema), values: { name: target && target !== 'new' ? target.name : '', capacity: target && target !== 'new' ? target.capacity : 4 } })
  const submit = form.handleSubmit(async (v) => {
    try {
      if (target === 'new') await create.mutateAsync(v)
      else if (target) await update.mutateAsync({ id: target.id, patch: v })
      onClose()
    } catch (e) {
      if ((e as { code?: string }).code === 'duplicate_name') form.setError('name', { message: t('o.err.duplicate_name') })
    }
  })
  const { errors } = form.formState
  return (
    <Sheet open={!!target} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-md">
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <SheetHeader><SheetTitle>{target === 'new' ? t('o.tables.add') : t('o.tables.edit')}</SheetTitle></SheetHeader>
          <div className="flex-1 space-y-4 px-4">
            <div className="space-y-1.5">
              <Label htmlFor="tb-name">{t('o.tables.name')}</Label>
              <Input id="tb-name" aria-invalid={!!errors.name} {...form.register('name')} />
              {errors.name && <p className="text-sm text-destructive" role="alert">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tb-cap">{t('o.tables.capacity')}</Label>
              <Input id="tb-cap" type="number" min={1} max={30} aria-invalid={!!errors.capacity} {...form.register('capacity', { valueAsNumber: true })} />
              {errors.capacity && <p className="text-sm text-destructive" role="alert">{errors.capacity.message}</p>}
            </div>
          </div>
          <SheetFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>{t('o.tables.save')}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
