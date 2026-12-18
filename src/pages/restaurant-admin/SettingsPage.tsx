import { useSearchParams } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import { useMyRestaurant, useRestaurantPerms } from '@/features/restaurant/hooks'
import { BrandingTab } from '@/features/restaurant/BrandingTab'
import { DeliveryTab, HoursTab, NotifyTab } from '@/features/restaurant/OperationsTabs'
import { ProfileTab } from '@/features/restaurant/ProfileTab'

const TABS = ['profile', 'branding', 'hours', 'delivery', 'notifications'] as const
type Tab = (typeof TABS)[number]

export default function SettingsPage() {
  const { t } = useT()
  const [sp, setSp] = useSearchParams()
  const { can, isLoading: permsLoading } = useRestaurantPerms()
  const { data: r, isLoading, error, refetch } = useMyRestaurant()
  const settings = can('settings.manage')
  const branding = can('branding.manage')
  const allowed = TABS.filter((x) => (x === 'branding' ? branding : settings))
  const param = sp.get('tab')
  const tab: Tab = allowed.find((x) => x === param) ?? allowed[0]

  const title = <PageHeader title={t('rnav.settings')} />
  if (error) return <>{title}<QueryError error={error} onRetry={() => refetch()} /></>
  if (isLoading || permsLoading || !r) return <>{title}<Skeleton className="h-96 w-full rounded-xl" /></>
  if (!allowed.length) return <>{title}<EmptyState title={t('r.settings.noTab')} /></>

  return (
    <>
      {title}
      <Tabs value={tab} onValueChange={(v) => setSp((p) => { const n = new URLSearchParams(p); n.set('tab', String(v)); return n }, { replace: true })}>
        <TabsList className="max-w-full overflow-x-auto">
          {allowed.map((x) => <TabsTrigger key={x} value={x}>{t(`r.settings.tabs.${x}` as TKey)}</TabsTrigger>)}
        </TabsList>
        <div className="pt-4">
          {settings && <TabsContent value="profile"><ProfileTab key={r.updated_at} restaurant={r} canEdit /></TabsContent>}
          {branding && <TabsContent value="branding"><BrandingTab key={r.updated_at} restaurant={r} canEdit canProfile={settings} /></TabsContent>}
          {settings && <TabsContent value="hours"><HoursTab key={r.updated_at} restaurant={r} canEdit /></TabsContent>}
          {settings && <TabsContent value="delivery"><DeliveryTab key={r.updated_at} restaurant={r} canEdit /></TabsContent>}
          {settings && <TabsContent value="notifications"><NotifyTab key={r.updated_at} restaurant={r} canEdit /></TabsContent>}
        </div>
      </Tabs>
    </>
  )
}
