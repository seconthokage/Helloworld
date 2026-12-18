import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/hooks/useT'
import { toastError } from '@/lib/errors'
import { keys } from '@/lib/query'
import { api } from '@/services'

type ListParams = Parameters<typeof api.listRestaurants>[0]

export function useRestaurants(params: ListParams) {
  return useQuery({ queryKey: keys.restaurants.list(params), queryFn: () => api.listRestaurants(params), placeholderData: keepPreviousData })
}

export function useRestaurant(id: string) {
  return useQuery({ queryKey: keys.restaurants.detail(id), queryFn: () => api.getRestaurant(id), retry: false })
}

function useInvalidateAfterStatus() {
  const qc = useQueryClient()
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: keys.restaurants.all }),
    qc.invalidateQueries({ queryKey: keys.overview }),
    qc.invalidateQueries({ queryKey: keys.activity.all }),
    qc.invalidateQueries({ queryKey: keys.analytics.all }),
  ])
}

export function useSuspendRestaurant() {
  const { t } = useT()
  const done = useInvalidateAfterStatus()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.suspendRestaurant(id, reason),
    onSuccess: () => { toast.success(t('sa.restaurants.suspended')); return done() },
    onError: (e) => toastError(t, e),
  })
}

export function useReactivateRestaurant() {
  const { t } = useT()
  const done = useInvalidateAfterStatus()
  return useMutation({
    mutationFn: (id: string) => api.reactivateRestaurant(id),
    onSuccess: () => { toast.success(t('sa.restaurants.reactivated')); return done() },
    onError: (e) => toastError(t, e),
  })
}
