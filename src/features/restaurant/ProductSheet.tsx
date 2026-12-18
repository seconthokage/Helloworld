import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import { restaurantApi } from '@/services'
import type { Category, Product } from '@/types/db'
import { useCreateProduct, useRestaurantId, useUpdateProduct } from './hooks'
import { ImageUploader } from './ImageUploader'
import { productSchema } from './schemas'

type FV = { name: string; description: string; price: number; category_id: string; is_available: boolean; is_popular: boolean }

function ProductForm({ product, categories, onClose }: { product: Product | null; categories: Category[]; onClose: () => void }) {
  const { t } = useT()
  const rid = useRestaurantId()
  const create = useCreateProduct()
  const update = useUpdateProduct()
  const [image, setImage] = useState(product?.image_url ?? null)
  const [busy, setBusy] = useState(false)
  const schema = useMemo(() => productSchema((c) => t(`r.v.${c}` as TKey)).omit({ image_url: true }), [t])
  const form = useForm<FV>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? '', description: product?.description ?? '', price: product?.price ?? (undefined as unknown as number),
      category_id: product?.category_id ?? categories[0]?.id ?? '', is_available: product?.is_available ?? true, is_popular: product?.is_popular ?? false,
    },
  })
  const { errors } = form.formState
  const pending = busy || create.isPending || update.isPending

  const submit = form.handleSubmit(async (v) => {
    setBusy(true)
    try {
      // New images go to storage first (path is verified by the service); the product then references the returned URL.
      let image_url = image
      if (image && image !== product?.image_url) image_url = await restaurantApi.uploadImage(rid, `restaurants/${rid}/products/${crypto.randomUUID()}.webp`, image)
      if (product) await update.mutateAsync({ id: product.id, patch: { ...v, image_url } })
      else await create.mutateAsync({ ...v, image_url })
      onClose()
    } catch { /* toast shown by the mutation */ } finally { setBusy(false) }
  })

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-4">
        <div className="space-y-1.5">
          <Label htmlFor="pr-name">{t('r.menu.name')}</Label>
          <Input id="pr-name" autoComplete="off" aria-invalid={!!errors.name} {...form.register('name')} />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pr-desc">{t('r.menu.description')}</Label>
          <Textarea id="pr-desc" rows={3} aria-invalid={!!errors.description} {...form.register('description')} />
          {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pr-price">{t('r.menu.price')}</Label>
            <Input id="pr-price" type="number" inputMode="numeric" min={1} step={1} aria-invalid={!!errors.price} {...form.register('price', { valueAsNumber: true })} />
            {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pr-cat">{t('r.menu.category')}</Label>
            <Controller control={form.control} name="category_id" render={({ field }) => (
              <FilterSelect className="w-full" label={t('r.menu.category')} value={field.value} onChange={field.onChange}
                options={[{ value: '', label: t('r.menu.categoryPlaceholder') }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
            )} />
            {errors.category_id && <p className="text-sm text-destructive">{errors.category_id.message}</p>}
          </div>
        </div>
        <ImageUploader kind="product" label={t('r.menu.image')} value={image} onChange={setImage} onRemove={() => setImage(null)} />
        {(['is_available', 'is_popular'] as const).map((k) => (
          <Controller key={k} control={form.control} name={k} render={({ field }) => (
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor={`pr-${k}`}>{t(k === 'is_available' ? 'r.menu.isAvailable' : 'r.menu.isPopular')}</Label>
              <Switch id={`pr-${k}`} checked={field.value} onCheckedChange={(v) => field.onChange(v)} />
            </div>
          )} />
        ))}
      </div>
      <SheetFooter>
        <Button type="submit" disabled={pending}>{pending ? t('sa.saving') : t('sa.save')}</Button>
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>{t('common.cancel')}</Button>
      </SheetFooter>
    </form>
  )
}

/** `product`: null = create, Product = edit. `open` controls visibility. */
export function ProductSheet({ open, product, categories, onClose }: { open: boolean; product: Product | null; categories: Category[]; onClose: () => void }) {
  const { t } = useT()
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader><SheetTitle>{product ? t('r.menu.editTitle') : t('r.menu.createTitle')}</SheetTitle></SheetHeader>
        {open && <ProductForm key={product?.id ?? 'new'} product={product} categories={categories} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}
