import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/hooks/useT'
import { toastError } from '@/lib/errors'
import { keys } from '@/lib/query'
import { api } from '@/services'
import type { MyPermissions } from '@/services/types'
import { useSession } from '@/stores/session'
import { hasPlatformPerm, type Actor, type PlatformPermission } from './permissions'

/** Permissions as the service layer computes them for the current session (UI uses them only to hide/disable things). */
export function useMyPermissions() {
  const userId = useSession((s) => s.user?.id)
  return useQuery({ queryKey: keys.me.permissions(userId), queryFn: () => api.getMyPermissions(), enabled: !!userId, staleTime: 5_000, retry: false })
}

export function actorFromMine(m: MyPermissions): Actor {
  const restaurantPerms: Record<string, string[]> = {}
  for (const x of m.memberships) restaurantPerms[x.restaurantId] = x.perms
  return {
    profile: { id: m.userId, platform_role: m.platformRole, status: m.status },
    memberships: m.memberships.map((x) => ({ restaurant_id: x.restaurantId, role: x.role, status: 'active' as const })),
    platformPerms: m.platformPerms, restaurantPerms,
  }
}

export function usePermissions() {
  const q = useMyPermissions()
  const actor = q.data ? actorFromMine(q.data) : null
  return { actor, isLoading: q.isLoading, can: (p: PlatformPermission) => !!actor && hasPlatformPerm(actor, p) }
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: keys.administrators.all }),
    qc.invalidateQueries({ queryKey: keys.invitations.all }),
    qc.invalidateQueries({ queryKey: keys.activity.all }),
    qc.invalidateQueries({ queryKey: ['me'] }),
    qc.invalidateQueries({ queryKey: ['rest'] }),
  ])
}

export const useInvitations = (params: Parameters<typeof api.listInvitations>[0]) =>
  useQuery({ queryKey: keys.invitations.list(params), queryFn: () => api.listInvitations(params), placeholderData: keepPreviousData })

export const useAdminActivity = (userId: string | null, page: number) =>
  useQuery({ queryKey: keys.adminActivity(userId ?? '', page), queryFn: () => api.listAdminActivity(userId!, page), enabled: !!userId, placeholderData: keepPreviousData })

export const useInvitableRestaurants = (search: string, enabled: boolean) =>
  useQuery({ queryKey: ['administrators', 'restaurants', search], queryFn: () => api.listInvitableRestaurants({ search }), enabled, placeholderData: keepPreviousData })

export function useInviteAdministrator() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({
    mutationFn: (v: Parameters<typeof api.inviteAdministrator>[0]) => api.inviteAdministrator(v),
    onSuccess: () => done(),
    onError: (e) => toastError(t, e),
  })
}

export function useResendInvitation() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({ mutationFn: (id: string) => api.resendInvitation(id), onSuccess: () => done(), onError: (e) => toastError(t, e) })
}

export function useRevokeInvitation() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({ mutationFn: (id: string) => api.revokeInvitation(id), onSuccess: () => { toast.success(t('sa.adm.toastRevoked')); return done() }, onError: (e) => toastError(t, e) })
}

export function useSuspendAdministrator() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.suspendAdministrator(id, reason),
    onSuccess: () => { toast.success(t('sa.adm.toastSuspended')); return done() }, onError: (e) => toastError(t, e),
  })
}

export function useReactivateAdministrator() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({ mutationFn: (id: string) => api.reactivateAdministrator(id), onSuccess: () => { toast.success(t('sa.adm.toastReactivated')); return done() }, onError: (e) => toastError(t, e) })
}

export function useUpdatePermissions() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({
    mutationFn: (v: { userId: string; restaurantId: string | null; permissions: string[] }) => api.updateAdministratorPermissions(v.userId, v.restaurantId, v.permissions),
    onSuccess: () => { toast.success(t('sa.adm.toastPermsSaved')); return done() }, onError: (e) => toastError(t, e),
  })
}

export function useRemoveMembership() {
  const { t } = useT()
  const done = useInvalidate()
  return useMutation({ mutationFn: (id: string) => api.removeRestaurantMembership(id), onSuccess: () => { toast.success(t('sa.adm.toastRemoved')); return done() }, onError: (e) => toastError(t, e) })
}
