import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useT } from '@/hooks/useT'
import { useReactivateRestaurant, useSuspendRestaurant } from './hooks'

export type StatusAction = { id: string; name: string; mode: 'suspend' | 'reactivate' } | null

/** Suspend (reason required) / reactivate confirmation, shared by list and detail pages. */
export function StatusDialog({ action, onClose }: { action: StatusAction; onClose: () => void }) {
  const { t } = useT()
  const suspend = useSuspendRestaurant()
  const reactivate = useReactivateRestaurant()
  const suspending = action?.mode === 'suspend'
  return (
    <ConfirmDialog
      open={!!action}
      onOpenChange={(o) => { if (!o) onClose() }}
      title={suspending ? t('sa.restaurants.suspendTitle', { name: action?.name ?? '' }) : t('sa.restaurants.reactivateTitle', { name: action?.name ?? '' })}
      description={suspending ? t('sa.restaurants.suspendText') : t('sa.restaurants.reactivateText')}
      confirmLabel={suspending ? t('sa.restaurants.suspend') : t('sa.restaurants.reactivate')}
      destructive={suspending}
      requireReason={suspending}
      onConfirm={(reason) => (suspending ? suspend.mutateAsync({ id: action!.id, reason }) : reactivate.mutateAsync(action!.id))}
    />
  )
}
