import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'

type Params = Parameters<typeof api.listActivity>[0]
export const useActivity = (params: Params) =>
  useQuery({ queryKey: keys.activity.list(params), queryFn: () => api.listActivity(params), placeholderData: keepPreviousData })
