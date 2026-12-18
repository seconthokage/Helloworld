import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { keys } from '@/lib/query'
import { api } from '@/services'
import type { Range } from '@/services/types'

export const useRevenueSeries = (range: Range) => useQuery({ queryKey: keys.analytics.revenue(range), queryFn: () => api.getRevenueSeries(range), placeholderData: keepPreviousData })
export const useRevenueSummary = (range: Range) => useQuery({ queryKey: keys.analytics.revenueSummary(range), queryFn: () => api.getRevenueSummary(range), placeholderData: keepPreviousData })
export const useGmvSeries = (range: Range) => useQuery({ queryKey: keys.analytics.gmv(range), queryFn: () => api.getGmvSeries(range), placeholderData: keepPreviousData })
