import { zodResolver } from '@hookform/resolvers/zod'
import { Database } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/hooks/useT'
import type { Locale } from '@/lib/i18n'
import { isDemoMode } from '@/services'
import { Gate } from '@/components/shared/Gate'
import { usePermissions } from '@/features/administrators/hooks'
import { BrandSection } from '@/features/settings/BrandSection'
import { useResetDemoData, useSettings, useUpdateSettings } from '@/features/settings/hooks'

interface FormValues { support_email: string; maintenance_mode: boolean }

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 py-6 md:grid-cols-[240px_1fr]">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="max-w-xl space-y-4">{children}</div>
    </section>
  )
}

export default function SettingsPage() {
  const { t, locale, setLocale } = useT()
  const { data, isLoading, isError, refetch } = useSettings()
  const update = useUpdateSettings()
  const reset = useResetDemoData()
  const isSuper = usePermissions().actor?.profile.platform_role === 'super_admin'
  const [maintenanceConfirm, setMaintenanceConfirm] = useState(false)
  const [resetConfirm, setResetConfirm] = useState(false)

  const schema = useMemo(() => z.object({
    support_email: z.string().trim().min(1, t('sa.settings.emailRequired')).pipe(z.email(t('sa.settings.emailInvalid'))),
    maintenance_mode: z.boolean(),
  }), [t])
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: data ? { support_email: data.support_email, maintenance_mode: data.maintenance_mode } : undefined,
    defaultValues: { support_email: '', maintenance_mode: false },
  })
  const { errors, isDirty } = form.formState
  const maintenance = form.watch('maintenance_mode')

  if (isError) return (<><PageHeader title={t('nav.settings')} /><ErrorState onRetry={() => refetch()} /></>)
  if (isLoading || !data) {
    return (
      <>
        <PageHeader title={t('nav.settings')} />
        <div className="space-y-6" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}</div>
      </>
    )
  }

  const submit = form.handleSubmit(async (v) => {
    try {
      await update.mutateAsync({ support_email: v.support_email, maintenance_mode: v.maintenance_mode })
    } catch { /* toast shown by the mutation */ }
  })

  return (
    <>
      <PageHeader title={t('nav.settings')} />
      <div className="divide-y">
        <Section title={t('sa.settings.languageTitle')} description={t('sa.settings.languageText')}>
          <div className="space-y-1.5">
            <Label>{t('settings.language')}</Label>
            <FilterSelect label={t('settings.language')} value={locale} onChange={(v) => setLocale(v as Locale)} className="w-full sm:w-56"
              options={[{ value: 'uz', label: 'Oʻzbekcha' }, { value: 'ru', label: 'Русский' }]} />
          </div>
        </Section>

        <form onSubmit={submit} noValidate>
          <Section title={t('sa.settings.platformTitle')} description={t('sa.settings.platformText')}>
            <div className="space-y-1.5">
              <Label htmlFor="support_email">{t('sa.settings.supportEmail')}</Label>
              <Input id="support_email" type="email" autoComplete="off" aria-invalid={!!errors.support_email} {...form.register('support_email')} />
              {errors.support_email && <p className="text-sm text-destructive">{errors.support_email.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currency">{t('sa.settings.currency')}</Label>
              <Input id="currency" value={`${data.default_currency} (${t('sa.settings.currencyName')})`} readOnly disabled />
            </div>
            <Controller control={form.control} name="maintenance_mode" render={({ field }) => (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor="maintenance">{t('sa.settings.maintenance')}</Label>
                  <p className="text-sm text-muted-foreground">{t('sa.settings.maintenanceText')}</p>
                </div>
                <Switch id="maintenance" checked={field.value} onCheckedChange={() => setMaintenanceConfirm(true)} />
              </div>
            )} />
            <div>
              <Button type="submit" disabled={!isDirty || update.isPending}>{update.isPending ? t('sa.saving') : t('sa.save')}</Button>
            </div>
          </Section>
        </form>

        {isSuper && <BrandSection key={`${data.platform_name}|${data.platform_slogan}|${data.platform_logo_url ?? ''}`} settings={data} />}

        {isDemoMode && (
          <Section title={t('sa.settings.demoTitle')} description={t('sa.settings.demoText')}>
            <div>
              <Gate allowed={isSuper}><Button variant="outline" disabled={reset.isPending} onClick={() => setResetConfirm(true)}><Database /> {t('sa.settings.resetDemo')}</Button></Gate>
            </div>
          </Section>
        )}
      </div>

      <ConfirmDialog
        open={maintenanceConfirm} onOpenChange={setMaintenanceConfirm} destructive={!maintenance}
        title={maintenance ? t('sa.settings.maintenanceOffTitle') : t('sa.settings.maintenanceOnTitle')}
        description={maintenance ? t('sa.settings.maintenanceOffText') : t('sa.settings.maintenanceOnText')}
        onConfirm={() => form.setValue('maintenance_mode', !maintenance, { shouldDirty: true })}
      />
      <ConfirmDialog
        open={resetConfirm} onOpenChange={setResetConfirm} destructive
        title={t('sa.settings.resetTitle')} description={t('sa.settings.resetText')} confirmLabel={t('sa.settings.resetDemo')}
        onConfirm={() => reset.mutateAsync()}
      />
    </>
  )
}
