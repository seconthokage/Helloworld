import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

export const keys = {
  overview: ['overview'] as const,
  restaurants: {
    all: ['restaurants'] as const,
    list: (p: unknown) => ['restaurants', 'list', p] as const,
    detail: (id: string) => ['restaurants', 'detail', id] as const,
  },
  applications: { all: ['applications'] as const, counts: ['applications', 'counts'] as const, list: (p: unknown) => ['applications', 'list', p] as const },
  subscriptions: {
    all: ['subscriptions'] as const,
    plans: ['subscriptions', 'plans'] as const,
    list: (p: unknown) => ['subscriptions', 'list', p] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    revenue: (range: string) => ['analytics', 'revenue', range] as const,
    revenueSummary: (range: string) => ['analytics', 'revenue-summary', range] as const,
    gmv: (range: string) => ['analytics', 'gmv', range] as const,
    platform: (range: string) => ['analytics', 'platform', range] as const,
  },
  administrators: { all: ['administrators'] as const, list: (p: unknown) => ['administrators', 'list', p] as const, users: (p: unknown) => ['administrators', 'users', p] as const },
  me: { permissions: (userId: string | undefined) => ['me', 'permissions', userId] as const },
  invitations: { all: ['invitations'] as const, list: (p: unknown) => ['invitations', 'list', p] as const },
  adminActivity: (userId: string, page: number) => ['administrators', 'activity', userId, page] as const,
  notifications: { all: ['notifications'] as const },
  activity: { all: ['activity'] as const, list: (p: unknown) => ['activity', 'list', p] as const },
  settings: { all: ['settings'] as const },
}
