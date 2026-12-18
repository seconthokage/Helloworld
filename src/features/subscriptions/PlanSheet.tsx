import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { useMemo } from 'react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useT } from '@/hooks/useT'
import type { SubscriptionPlan } from '@/types/db'
import { useSavePlan } from './hooks'

export type PlanTarget = SubscriptionPlan | 'new' | null

type LimitKey = 'max_restaurants' | 'max_employees' | 'max_products'
const LIMITS: LimitKey[] = ['max_restaurants', 'max_employees', 'max_products']

interface FormValues {
  name: string
  code: string
  price_monthly: number
  duration_days: number
  max_restaurants: number | null
  max_employees: number | null
  max_products: number | null
  features_text: string
  is_active: boolean
}

function PlanForm({ plan, plans, onClose }: { plan: SubscriptionPlan | null; plans: SubscriptionPlan[]; onClose: () => void }) {
  const { t } = useT()
  const save = useSavePlan()
  const schema = useMemo(() => {
    const limit = z.number({ error: t('sa.plans.errLimit') }).int(t('sa.plans.errLimit')).min(1, t('sa.plans.errLimit')).nullable()
    return z.object({
      name: z.string().trim().min(2, t('sa.plans.errName')).max(40, t('sa.plans.errName')),
      code: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('sa.plans.errCode'))
        .refine((c) => !plans.some((p) => p.code === c && p.id !== plan?.id), t('sa.plans.errCodeTaken')),
      price_monthly: z.number({ error: t('sa.plans.errPrice') }).int(t('sa.plans.errPrice')).min(0, t('sa.plans.errPrice')),
      duration_days: z.number({ error: t('sa.plans.errDuration') }).int(t('sa.plans.errDuration')).min(1, t('sa.plans.errDuration')).max(365, t('sa.plans.errDuration')),
      max_restaurants: limit,
      max_employees: limit,
      max_products: limit,
      features_text: z.string(),
      is_active: z.boolean(),
    })
  }, [t, plans, plan])

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: plan?.name ?? '', code: plan?.code ?? '', price_monthly: plan?.price_monthly ?? 0, duration_days: plan?.duration_days ?? 30,
      max_restaurants: plan ? plan.max_restaurants : 1, max_employees: plan ? plan.max_employees : 5, max_products: plan ? plan.max_products : 50,
      features_text: plan?.features.join('\n') ?? '', is_active: plan?.is_active ?? true,
    },
  })
  const { errors, isDirty } = form.formState

  const submit = form.handleSubmit(async (v) => {
    const { features_text, ...rest } = v
    const features = features_text.split('\n').map((l) => l.trim()).filter(Boolean)
    const sort_order = plan?.sort_order ?? Math.max(0, ...plans.map((p) => p.sort_order)) + 1
    try {
      await save.mutateAsync({ id: plan?.id, input: { ...rest, features, sort_order } })
      onClose()
    } catch { /* toast shown by the mutation */ }
  })

  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined
  const field = (id: keyof FormValues, label: string, input: React.ReactNode) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {input}
      {err(id) && <p className="text-sm text-destructive">{err(id)}</p>}
    </div>
  )

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-4 overflow-y-auto px-4">
        {field('name', t('sa.plans.name'), <Input id="name" aria-invalid={!!errors.name} {...form.register('name')} />)}
        {field('code', t('sa.plans.code'), <Input id="code" aria-invalid={!!errors.code} {...form.register('code')} />)}
        <div className="grid grid-cols-2 gap-3">
          {field('price_monthly', t('sa.plans.price'), <Input id="price_monthly" type="number" inputMode="numeric" min={0} aria-invalid={!!errors.price_monthly} className="tnum" {...form.register('price_monthly', { valueAsNumber: true })} />)}
          {field('duration_days', t('sa.plans.duration'), <Input id="duration_days" type="number" inputMode="numeric" min={1} max={365} aria-invalid={!!errors.duration_days} className="tnum" {...form.register('duration_days', { valueAsNumber: true })} />)}
        </div>
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">{t('sa.plans.limits')}</legend>
          {LIMITS.map((name) => (
            <Controller key={name} control={form.control} name={name} render={({ field: f }) => (
              <div className="space-y-1.5">
                <Label htmlFor={name}>{t(`sa.plans.${name}`)}</Label>
                <div className="flex items-center gap-3">
                  <Input id={name} type="number" inputMode="numeric" min={1} className="tnum" aria-invalid={!!errors[name]} disabled={f.value === null}
                    value={f.value === null || Number.isNaN(f.value) ? '' : f.value}
                    onChange={(e) => f.onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))} />
                  <Label className="shrink-0 gap-2 font-normal">
                    <Checkbox checked={f.value === null} onCheckedChange={(c) => f.onChange(c ? null : 1)} />
                    {t('sa.plans.unlimited')}
                  </Label>
                </div>
                {errors[name] && <p className="text-sm text-destructive">{errors[name]?.message}</p>}
              </div>
            )} />
          ))}
        </fieldset>
        {field('features_text', t('sa.plans.features'), <Textarea id="features_text" rows={6} {...form.register('features_text')} />)}
        <p className="-mt-2 text-xs text-muted-foreground">{t('sa.plans.featuresHint')}</p>
        <Controller control={form.control} name="is_active" render={({ field: f }) => (
          <Label className="gap-3 font-normal">
            <Switch checked={f.value} onCheckedChange={f.onChange} />
            {t('sa.plans.active')}
          </Label>
        )} />
      </div>
      <SheetFooter>
        <Button type="submit" disabled={save.isPending || !isDirty}>{save.isPending ? t('sa.saving') : t('sa.save')}</Button>
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>{t('common.cancel')}</Button>
      </SheetFooter>
    </form>
  )
}

export function PlanSheet({ target, plans, onClose }: { target: PlanTarget; plans: SubscriptionPlan[]; onClose: () => void }) {
  const { t } = useT()
  const plan = target && target !== 'new' ? target : null
  return (
    <Sheet open={!!target} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{plan ? t('sa.plans.editTitle', { name: plan.name }) : t('sa.plans.newTitle')}</SheetTitle>
          <SheetDescription>{t('sa.plans.formHint')}</SheetDescription>
        </SheetHeader>
        {target && <PlanForm key={plan?.id ?? 'new'} plan={plan} plans={plans} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}
