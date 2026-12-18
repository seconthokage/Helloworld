import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import type { DeliverySettings, NotificationSettings, OpeningHours, Restaurant } from '@/types/db'
import { useUpdateRestaurant } from './hooks'
import { deliverySchema, hoursSchema, WEEKDAYS } from './schemas'

interface TabProps { restaurant: Restaurant; canEdit: boolean }

function SaveButton({ disabled, pending }: { disabled: boolean; pending: boolean }) {
  const { t } = useT()
  return <Button type="submit" disabled={disabled || pending}>{pending ? t('sa.saving') : t('sa.save')}</Button>
}

export function HoursTab({ restaurant: r, canEdit }: TabProps) {
  const { t } = useT()
  const update = useUpdateRestaurant()
  const schema = useMemo(() => hoursSchema((c) => t(`r.v.${c}` as TKey)), [t])
  const form = useForm<OpeningHours>({ resolver: zodResolver(schema), defaultValues: r.opening_hours })
  const { errors, isDirty } = form.formState
  const submit = form.handleSubmit(async (v) => {
    try { await update.mutateAsync({ opening_hours: v }); form.reset(v) } catch { /* toast shown */ }
  })
  return (
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-3">
      <h2 className="text-base font-semibold">{t('r.settings.hours.title')}</h2>
      {WEEKDAYS.map((d) => {
        const closed = form.watch(`${d}.closed`)
        const label = t(`r.settings.hours.days.${d}`)
        return (
          <div key={d} className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 rounded-lg border p-3 sm:grid-cols-[140px_1fr_1fr_auto]">
            <div className="pt-2 text-sm font-medium">{label}</div>
            <div className="order-last col-span-2 grid grid-cols-2 gap-3 sm:order-none sm:col-span-2">
              {(['open', 'close'] as const).map((k) => (
                <div key={k} className="space-y-1">
                  <Label htmlFor={`h-${d}-${k}`} className="text-xs text-muted-foreground">{t(`r.settings.hours.${k}`)}</Label>
                  <Input id={`h-${d}-${k}`} type="time" disabled={!canEdit || closed} aria-invalid={!!errors[d]?.[k]} aria-label={`${label}: ${t(`r.settings.hours.${k}`)}`} {...form.register(`${d}.${k}`)} />
                  {errors[d]?.[k] && <p className="text-xs text-destructive">{errors[d]?.[k]?.message}</p>}
                </div>
              ))}
            </div>
            <Controller control={form.control} name={`${d}.closed`} render={({ field }) => (
              <label className="flex items-center gap-2 pt-2 text-sm">
                <Switch checked={field.value} disabled={!canEdit} onCheckedChange={(v) => field.onChange(v)} aria-label={`${label}: ${t('r.settings.hours.closed')}`} />
                <span className="whitespace-nowrap">{t('r.settings.hours.closed')}</span>
              </label>
            )} />
          </div>
        )
      })}
      <SaveButton disabled={!canEdit || !isDirty} pending={update.isPending} />
    </form>
  )
}

export function DeliveryTab({ restaurant: r, canEdit }: TabProps) {
  const { t } = useT()
  const update = useUpdateRestaurant()
  const schema = useMemo(() => deliverySchema((c) => t(`r.v.${c}` as TKey)), [t])
  const form = useForm<DeliverySettings>({ resolver: zodResolver(schema), defaultValues: r.delivery })
  const { errors, isDirty } = form.formState
  const submit = form.handleSubmit(async (v) => {
    try { await update.mutateAsync({ delivery: v }); form.reset(v) } catch { /* toast shown */ }
  })
  const num = (name: 'fee' | 'min_order' | 'radius_km' | 'eta_minutes', label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`d-${name}`}>{label}</Label>
      <Input id={`d-${name}`} type="number" inputMode="numeric" min={0} disabled={!canEdit} aria-invalid={!!errors[name]} {...form.register(name, { valueAsNumber: true })} />
      {errors[name] && <p className="text-sm text-destructive">{errors[name]?.message}</p>}
    </div>
  )
  return (
    <form onSubmit={submit} noValidate className="max-w-xl space-y-4">
      <h2 className="text-base font-semibold">{t('r.settings.delivery.title')}</h2>
      <Controller control={form.control} name="enabled" render={({ field }) => (
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor="d-enabled">{t('r.settings.delivery.enabled')}</Label>
            <p className="text-sm text-muted-foreground">{t('r.settings.delivery.enabledText')}</p>
          </div>
          <Switch id="d-enabled" checked={field.value} disabled={!canEdit} onCheckedChange={(v) => field.onChange(v)} />
        </div>
      )} />
      <div className="grid gap-4 sm:grid-cols-2">
        {num('fee', t('r.settings.delivery.fee'))}
        {num('min_order', t('r.settings.delivery.minOrder'))}
        {num('radius_km', t('r.settings.delivery.radius'))}
        {num('eta_minutes', t('r.settings.delivery.eta'))}
      </div>
      <SaveButton disabled={!canEdit || !isDirty} pending={update.isPending} />
    </form>
  )
}

export function NotifyTab({ restaurant: r, canEdit }: TabProps) {
  const { t } = useT()
  const update = useUpdateRestaurant()
  const form = useForm<NotificationSettings>({ defaultValues: r.notifications })
  const submit = form.handleSubmit(async (v) => {
    try { await update.mutateAsync({ notifications: v }); form.reset(v) } catch { /* toast shown */ }
  })
  const row = (name: keyof NotificationSettings, label: string, text: string) => (
    <Controller control={form.control} name={name} render={({ field }) => (
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label htmlFor={`n-${name}`}>{label}</Label>
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
        <Switch id={`n-${name}`} checked={field.value} disabled={!canEdit} onCheckedChange={(v) => field.onChange(v)} />
      </div>
    )} />
  )
  return (
    <form onSubmit={submit} className="max-w-xl space-y-4">
      <h2 className="text-base font-semibold">{t('r.settings.notifications.title')}</h2>
      {row('order_sound', t('r.settings.notifications.sound'), t('r.settings.notifications.soundText'))}
      {row('email_on_order', t('r.settings.notifications.email'), t('r.settings.notifications.emailText'))}
      <SaveButton disabled={!canEdit || !form.formState.isDirty} pending={update.isPending} />
    </form>
  )
}
