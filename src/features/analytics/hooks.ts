import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'
import type { Range } from '@/services/types'

export const usePlatformAnalytics = (range: Range) =>
  useQuery({ queryKey: keys.analytics.platform(range), queryFn: () => api.getPlatformAnalytics(range), placeholderData: keepPreviousData })
