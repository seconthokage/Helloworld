import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { api } from '@/services'
import type { PublicBranding } from '@/services/types'

export const FALLBACK_BRANDING: PublicBranding = { name: 'NEXORA', slogan: 'One Platform. Every Restaurant.', logo_url: null }

/** Public platform branding (name / slogan / logo). No auth needed; defaults while loading. */
export function usePublicBranding(): PublicBranding {
  const { data } = useQuery({ queryKey: ['branding'], queryFn: () => api.getPublicBranding(), staleTime: 60_000 })
  return data ?? FALLBACK_BRANDING
}

/** Keeps document.title in sync with the platform name. */
export function BrandingEffect() {
  const { name } = usePublicBranding()
  useEffect(() => { document.title = name }, [name])
  return null
}
