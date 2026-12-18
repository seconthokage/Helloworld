import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/hooks/useT'
import { toastError } from '@/lib/errors'
import { keys } from '@/lib/query'
import { api } from '@/services'

export const useNotifications = (enabled = true) =>
  useQuery({ queryKey: keys.notifications.all, queryFn: () => api.listNotifications(), enabled })

/** Unread count for the topbar bell. */
export const useUnreadCount = (enabled = true) =>
  useQuery({ queryKey: keys.notifications.all, queryFn: () => api.listNotifications(), enabled, select: (n) => n.filter((x) => !x.read_at).length })

export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.notifications.all }),
  })
}

export function useMarkAllRead() {
  const { t } = useT()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => { toast.success(t('sa.notifications.allReadToast')); return qc.invalidateQueries({ queryKey: keys.notifications.all }) },
    onError: (e) => toastError(t, e),
  })
}
