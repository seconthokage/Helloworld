import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'

type Params = Parameters<typeof api.listUsers>[0]
export const useUsers = (params: Params) =>
  useQuery({ queryKey: keys.administrators.users(params), queryFn: () => api.listUsers(params), placeholderData: keepPreviousData })
