import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useT } from '@/hooks/useT'
import type { AdminListItem } from '@/services/types'
import { useUpdatePermissions } from './hooks'
import { grantablePermissions, ROLE_DEFAULTS, type Actor, type StaffRole } from './permissions'
import { PermissionChecklist } from './PermissionChecklist'

function Body({ target, actor, onClose }: { target: AdminListItem; actor: Actor; onClose: () => void }) {
  const { t } = useT()
  const save = useUpdatePermissions()
  const role = target.role as StaffRole
  const fixed = role === 'restaurant_owner' || role === 'super_admin'
  const [value, setValue] = useState(target.permissions)
  const scope = target.restaurant_id ? 'restaurant' : 'platform'
  const dirty = value.length !== target.permissions.length || value.some((p) => !target.permissions.includes(p))
  const submit = async () => {
    try {
      await save.mutateAsync({ userId: target.id, restaurantId: target.restaurant_id, permissions: value })
      onClose()
    } catch { /* toast shown by the mutation */ }
  }
  return (
    <>
      <div className="flex-1 space-y-3 overflow-y-auto px-4">
        {fixed && <p className="rounded-lg bg-muted p-3 text-sm">{t('sa.adm.fixedRole')}</p>}
        <PermissionChecklist idPrefix="edit" scope={scope} value={value} onChange={setValue} defaults={ROLE_DEFAULTS[role]} grantable={grantablePermissions(actor, target.restaurant_id, role)} disabled={fixed} />
      </div>
      <SheetFooter>
        <Button type="button" onClick={submit} disabled={fixed || !dirty || save.isPending}>{save.isPending ? t('sa.saving') : t('sa.save')}</Button>
        <Button type="button" variant="outline" onClick={onClose} disabled={save.isPending}>{t('common.cancel')}</Button>
      </SheetFooter>
    </>
  )
}

export function EditPermissionsSheet({ target, actor, onClose }: { target: AdminListItem | null; actor: Actor | null; onClose: () => void }) {
  const { t } = useT()
  return (
    <Sheet open={!!target} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{t('sa.adm.editTitle', { name: target?.full_name ?? '' })}</SheetTitle>
          <SheetDescription>{target ? t('sa.adm.editDesc', { role: t(`roles.${target.role}`), scope: target.restaurant_name ?? t('sa.adm.scopePlatform') }) : ''}</SheetDescription>
        </SheetHeader>
        {target && actor && <Body key={`${target.id}:${target.restaurant_id}`} target={target} actor={actor} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}
