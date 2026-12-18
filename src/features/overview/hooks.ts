import { useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'

export const useOverview = () => useQuery({ queryKey: keys.overview, queryFn: () => api.getOverview() })
