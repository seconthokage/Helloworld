import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ImageUploader } from '@/features/restaurant/ImageUploader'
import { useT } from '@/hooks/useT'
import type { PlatformSettings } from '@/types/db'
import { useSaveBrand } from './hooks'

type FV = { name: string; slogan: string }

/** White-label platform identity (super_admin only; the service enforces it). */
export function BrandSection({ settings }: { settings: PlatformSettings }) {
  const { t } = useT()
  const save = useSaveBrand()
  const [logo, setLogo] = useState(settings.platform_logo_url)
  const schema = useMemo(() => z.object({
    name: z.string().trim().min(2, t('r.v.brandName')).max(30, t('r.v.brandName')),
    slogan: z.string().trim().max(60, t('r.v.brandSlogan')),
  }), [t])
  const form = useForm<FV>({ resolver: zodResolver(schema), defaultValues: { name: settings.platform_name, slogan: settings.platform_slogan } })
  const { errors, isDirty } = form.formState
  const logoChanged = logo !== settings.platform_logo_url
  const name = form.watch('name')
  const slogan = form.watch('slogan')

  const submit = form.handleSubmit(async (v) => {
    try {
      await save.mutateAsync({ name: v.name, slogan: v.slogan, logo, logoChanged })
      form.reset(v)
    } catch { /* toast shown by the mutation */ }
  })
  const reset = () => { form.reset({ name: settings.platform_name, slogan: settings.platform_slogan }); setLogo(settings.platform_logo_url) }

  return (
    <form onSubmit={submit} noValidate>
      <section className="grid gap-4 py-6 md:grid-cols-[240px_1fr]">
        <div>
          <h2 className="text-base font-semibold">{t('r.brand.title')}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('r.brand.text')}</p>
        </div>
        <div className="max-w-xl space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="brand-name">{t('r.brand.name')}</Label>
            <Input id="brand-name" autoComplete="off" aria-invalid={!!errors.name} {...form.register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="brand-slogan">{t('r.brand.slogan')}</Label>
            <Input id="brand-slogan" autoComplete="off" aria-invalid={!!errors.slogan} {...form.register('slogan')} />
            {errors.slogan && <p className="text-sm text-destructive">{errors.slogan.message}</p>}
          </div>
          <ImageUploader kind="logo" label={t('r.brand.logo')} hint={t('r.brand.logoHint')} value={logo} onChange={setLogo} onRemove={() => setLogo(null)} />
          <div className="space-y-1.5">
            <div className="text-sm font-medium">{t('r.brand.preview')}</div>
            <div className="flex min-h-16 flex-col justify-center gap-1 rounded-lg border bg-sidebar p-4">
              {logo ? <img src={logo} alt={name} className="h-8 w-auto max-w-40 object-contain" /> : (
                <span className="inline-flex items-center gap-2 text-lg font-bold uppercase tracking-[0.18em]"><span aria-hidden className="size-1.5 rounded-[1px] bg-accent" />{name}</span>
              )}
              {slogan && <span className="text-xs text-muted-foreground">{slogan}</span>}
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={(!isDirty && !logoChanged) || save.isPending}>{save.isPending ? t('sa.saving') : t('sa.save')}</Button>
            <Button type="button" variant="outline" disabled={(!isDirty && !logoChanged) || save.isPending} onClick={reset}>{t('r.brand.reset')}</Button>
          </div>
        </div>
      </section>
    </form>
  )
}
