import { useMatch } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { useRealtimeOrders } from '@/features/orders/hooks'
import { KitchenBoard } from '@/features/orders/KitchenBoard'
import { useRestaurantId } from '@/features/restaurant/hooks'
import { useT } from '@/hooks/useT'

/** Used by /kitchen (full screen, KitchenLayout) and /dashboard/kitchen (inside the panel; the panel layout already subscribes to realtime). */
export default function KitchenScreenPage() {
  const { t } = useT()
  const standalone = !!useMatch('/kitchen')
  useRealtimeOrders(useRestaurantId(), standalone)
  return (
    <>
      {standalone ? <h1 className="mb-4 text-2xl font-bold tracking-tight">{t('rnav.kitchen')}</h1> : <PageHeader title={t('rnav.kitchen')} />}
      <KitchenBoard />
    </>
  )
}
