import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useT } from '@/hooks/useT'
import { toastError } from '@/lib/errors'
import { keys } from '@/lib/query'
import { api } from '@/services'
import type { PlatformSettings } from '@/types/db'

export const useSettings = () => useQuery({ queryKey: keys.settings.all, queryFn: () => api.getSettings() })

export function useUpdateSettings() {
  const { t } = useT()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<PlatformSettings>) => api.updateSettings(patch),
    onSuccess: () => {
      toast.success(t('sa.settings.saved'))
      return Promise.all([qc.invalidateQueries({ queryKey: keys.settings.all }), qc.invalidateQueries({ queryKey: keys.activity.all }), qc.invalidateQueries({ queryKey: ['branding'] })])
    },
    onError: (e) => toastError(t, e),
  })
}

export function useResetDemoData() {
  const { t } = useT()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.resetDemoData(),
    onSuccess: () => { toast.success(t('sa.settings.resetDone')); return qc.invalidateQueries() },
    onError: (e) => toastError(t, e),
  })
}

/** Saves platform branding: uploads/removes the logo (path platform/logo.webp) and updates name + slogan. super_admin only (service-enforced). */
export function useSaveBrand() {
  const { t } = useT()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { name: string; slogan: string; logo: string | null; logoChanged: boolean }) => {
      let logoUrl: string | null | undefined
      if (v.logoChanged) {
        if (v.logo) logoUrl = await api.uploadPlatformImage('platform/logo.webp', v.logo)
        else await api.deletePlatformImage('platform/logo.webp')
      }
      return api.updateSettings({ platform_name: v.name, platform_slogan: v.slogan, ...(logoUrl ? { platform_logo_url: logoUrl } : {}) })
    },
    onSuccess: () => {
      toast.success(t('r.brand.saved'))
      return Promise.all([qc.invalidateQueries({ queryKey: keys.settings.all }), qc.invalidateQueries({ queryKey: keys.activity.all }), qc.invalidateQueries({ queryKey: ['branding'] })])
    },
    onError: (e) => toastError(t, e),
  })
}
