import { BellRing, CheckCircle2, CookingPot, PackageCheck, ThumbsUp, UtensilsCrossed, XCircle, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useT } from '@/hooks/useT'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/db'

const tone: Record<OrderStatus, string> = {
  new: 'text-info bg-info/10', accepted: 'text-info bg-info/10', preparing: 'text-accent-foreground bg-accent', ready: 'text-success bg-success/10',
  served: 'text-success bg-success/10', completed: 'text-success bg-success/10', cancelled: 'text-muted-foreground bg-muted',
}
export const statusIcon: Record<OrderStatus, LucideIcon> = {
  new: BellRing, accepted: ThumbsUp, preparing: CookingPot, ready: PackageCheck, served: UtensilsCrossed, completed: CheckCircle2, cancelled: XCircle,
}

/** Icon + label (never colour only). */
export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useT()
  const Icon = statusIcon[status]
  return (
    <Badge variant="outline" className={cn('border-transparent', tone[status], className)}>
      <Icon aria-hidden />{t(`o.status.${status}`)}
    </Badge>
  )
}
