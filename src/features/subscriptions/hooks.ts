import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/hooks/useT'
import { toastError } from '@/lib/errors'
import { keys } from '@/lib/query'
import { api } from '@/services'
import type { PlanInput } from '@/services/types'
import type { SubscriptionPlan } from '@/types/db'

export const usePlans = () => useQuery({ queryKey: keys.subscriptions.plans, queryFn: () => api.listPlans() })

type ListParams = Parameters<typeof api.listSubscriptions>[0]
export const useSubscriptions = (params: ListParams) =>
  useQuery({ queryKey: keys.subscriptions.list(params), queryFn: () => api.listSubscriptions(params), placeholderData: keepPreviousData })

export function useSavePlan() {
  const { t } = useT()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: PlanInput }): Promise<SubscriptionPlan> =>
      id ? api.savePlan({ ...input, id }) : api.createPlan(input),
    onSuccess: (_, v) => {
      toast.success(t(v.id ? 'sa.plans.saved' : 'sa.plans.created'))
      return Promise.all([
        qc.invalidateQueries({ queryKey: keys.subscriptions.all }),
        qc.invalidateQueries({ queryKey: keys.activity.all }),
        qc.invalidateQueries({ queryKey: keys.overview }),
      ])
    },
    onError: (e) => toastError(t, e, 'sa.plans.saveError'),
  })
}
