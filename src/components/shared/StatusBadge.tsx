import { Ban, CheckCircle2, Clock, CircleX, FlaskConical, Mail, AlertCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const map = {
  active: { icon: CheckCircle2, cls: 'text-success bg-success/10' },
  approved: { icon: CheckCircle2, cls: 'text-success bg-success/10' },
  pending: { icon: Clock, cls: 'text-info bg-info/10' },
  invited: { icon: Mail, cls: 'text-info bg-info/10' },
  trialing: { icon: FlaskConical, cls: 'text-info bg-info/10' },
  suspended: { icon: Ban, cls: 'text-destructive bg-destructive/10' },
  past_due: { icon: AlertCircle, cls: 'text-destructive bg-destructive/10' },
  rejected: { icon: CircleX, cls: 'text-muted-foreground bg-muted' },
  cancelled: { icon: CircleX, cls: 'text-muted-foreground bg-muted' },
  accepted: { icon: CheckCircle2, cls: 'text-success bg-success/10' },
  revoked: { icon: Ban, cls: 'text-muted-foreground bg-muted' },
  expired: { icon: Clock, cls: 'text-muted-foreground bg-muted' },
} as const satisfies Record<string, { icon: LucideIcon; cls: string }>

export type StatusKey = keyof typeof map

export function StatusBadge({ status, className }: { status: StatusKey; className?: string }) {
  const { t } = useT()
  const { icon: Icon, cls } = map[status]
  return (
    <Badge variant="outline" className={cn('gap-1 border-transparent', cls, className)}>
      <Icon className="size-3" aria-hidden />
      {t(`status.${status}` as TKey)}
    </Badge>
  )
}
