import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'

type Params = Parameters<typeof api.listAdmins>[0]
export const useAdmins = (params: Params) =>
  useQuery({ queryKey: keys.administrators.list(params), queryFn: () => api.listAdmins(params), placeholderData: keepPreviousData })
