import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { Controller, useForm, type Resolver } from 'react-hook-form'
import { FilterSelect } from '@/components/shared/FilterSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import type { InvitableRole } from '@/types/db'
import { useInviteAdministrator, usePermissions } from './hooks'
import { InviteLinkPanel } from './InviteLinkPanel'
import { canInviteRole, grantablePermissions, ROLE_DEFAULTS, type Actor } from './permissions'
import { PermissionChecklist } from './PermissionChecklist'
import { RestaurantPicker } from './RestaurantPicker'
import { INVITABLE_ROLES, INVITE_TTL_DAYS, inviteSchema } from './schemas'

interface FV { email: string; role: InvitableRole | ''; restaurantId: string | null; permissions: string[] }

export function invitableRoles(a: Actor, onlyRestaurantId?: string): InvitableRole[] {
  if (onlyRestaurantId) return INVITABLE_ROLES.filter((r) => r !== 'platform_admin' && canInviteRole(a, r, onlyRestaurantId))
  return INVITABLE_ROLES.filter((r) => canInviteRole(a, r, null) || a.memberships.some((m) => canInviteRole(a, r, m.restaurant_id)))
}

function InviteForm({ actor, onClose, fixedRestaurant }: { actor: Actor; onClose: () => void; fixedRestaurant?: { id: string; name: string } }) {
  const { t } = useT()
  const invite = useInviteAdministrator()
  const [restaurantName, setRestaurantName] = useState(fixedRestaurant?.name ?? '')
  const [result, setResult] = useState<{ url: string; email: string } | null>(null)
  const roles = useMemo(() => invitableRoles(actor, fixedRestaurant?.id), [actor, fixedRestaurant?.id])
  const schema = useMemo(() => inviteSchema((c) => t(`sa.adm.v.${c}` as TKey)), [t])
  const form = useForm<FV>({
    resolver: zodResolver(schema) as unknown as Resolver<FV>,
    defaultValues: { email: '', role: '', restaurantId: fixedRestaurant?.id ?? null, permissions: [] },
  })
  const { errors } = form.formState
  const role = form.watch('role')
  const restaurantId = form.watch('restaurantId')
  const perms = form.watch('permissions')
  const scope = role === 'platform_admin' ? 'platform' : 'restaurant'
  const defaults = role ? ROLE_DEFAULTS[role] : []
  const grantable = role ? grantablePermissions(actor, role === 'platform_admin' ? null : restaurantId, role) : []

  const submit = form.handleSubmit(async (v) => {
    try {
      const r = await invite.mutateAsync({ email: v.email, role: v.role as InvitableRole, restaurantId: v.restaurantId, permissions: v.permissions })
      setResult({ url: r.inviteUrl, email: r.invitation.email })
    } catch { /* toast shown by the mutation */ }
  })

  if (result) return <InviteLinkPanel url={result.url} email={result.email} onDone={onClose} />

  const pickRole = (r: string, onChange: (v: string) => void) => {
    onChange(r)
    const next = r as InvitableRole | ''
    form.setValue('permissions', next ? [...ROLE_DEFAULTS[next]] : [])
    // Single-restaurant owners/managers: no choice to make.
    if (fixedRestaurant) form.setValue('restaurantId', fixedRestaurant.id)
    else if (next === 'platform_admin') form.setValue('restaurantId', null)
    else if (next && actor.profile.platform_role !== 'super_admin' && actor.memberships.length === 1 && !form.getValues('restaurantId')) {
      form.setValue('restaurantId', actor.memberships[0].restaurant_id)
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
      <div className="flex-1 space-y-4 overflow-y-auto px-4">
        <div className="space-y-1.5">
          <Label htmlFor="inv-email">{t('sa.adm.email')}</Label>
          <Input id="inv-email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...form.register('email')} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="inv-role">{t('sa.adm.role')}</Label>
          <Controller control={form.control} name="role" render={({ field }) => (
            <FilterSelect className="w-full" label={t('sa.adm.role')} value={field.value} onChange={(v) => pickRole(v, field.onChange)}
              options={[{ value: '', label: t('sa.adm.rolePlaceholder') }, ...roles.map((r) => ({ value: r, label: t(`roles.${r}`) }))]} />
          )} />
          {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
        </div>
        {role && role !== 'platform_admin' && !fixedRestaurant && (
          <div className="space-y-1.5">
            <Label htmlFor="inv-restaurant">{t('sa.adm.restaurant')}</Label>
            <RestaurantPicker id="inv-restaurant" value={restaurantId} name={restaurantName} invalid={!!errors.restaurantId}
              onChange={(id, name) => { form.setValue('restaurantId', id, { shouldValidate: true }); setRestaurantName(name) }} />
            {errors.restaurantId && <p className="text-sm text-destructive">{errors.restaurantId.message}</p>}
          </div>
        )}
        {role && (
          <div className="space-y-2">
            <div className="text-sm font-medium">{t('sa.adm.permissions')}</div>
            <p className="text-xs text-muted-foreground">{t('sa.adm.permissionsHint')}</p>
            <PermissionChecklist idPrefix="inv" scope={scope} value={perms} onChange={(v) => form.setValue('permissions', v, { shouldDirty: true })} defaults={defaults} grantable={grantable} />
            {errors.permissions && <p className="text-sm text-destructive">{errors.permissions.message ?? errors.permissions.root?.message}</p>}
          </div>
        )}
        <p className="text-sm text-muted-foreground">{t('sa.adm.validity', { days: INVITE_TTL_DAYS })}</p>
      </div>
      <SheetFooter>
        <Button type="submit" disabled={invite.isPending}>{invite.isPending ? t('sa.adm.creating') : t('sa.adm.submitInvite')}</Button>
        <Button type="button" variant="outline" onClick={onClose} disabled={invite.isPending}>{t('common.cancel')}</Button>
      </SheetFooter>
    </form>
  )
}

/** `restaurant` pins the invitation to one restaurant (restaurant panel). The service still re-checks every right. */
export function InviteSheet({ open, onClose, restaurant }: { open: boolean; onClose: () => void; restaurant?: { id: string; name: string } }) {
  const { t } = useT()
  const { actor } = usePermissions()
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t('sa.adm.inviteTitle')}</SheetTitle>
          <SheetDescription>{t('sa.adm.inviteDesc')}</SheetDescription>
        </SheetHeader>
        {open && actor && <InviteForm actor={actor} onClose={onClose} fixedRestaurant={restaurant} />}
      </SheetContent>
    </Sheet>
  )
}
