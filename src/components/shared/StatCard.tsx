import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function StatCard({ label, value, delta, tone = 'muted', icon: Icon }: { label: string; value: string; delta?: string; tone?: 'muted' | 'success' | 'destructive'; icon?: LucideIcon }) {
  return (
    <Card size="sm" className="px-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        {Icon && <Icon className="size-4" aria-hidden />}
      </div>
      <div className="tnum text-2xl font-bold">{value}</div>
      {delta && <div className={cn('tnum text-xs', tone === 'success' && 'text-success', tone === 'destructive' && 'text-destructive', tone === 'muted' && 'text-muted-foreground')}>{delta}</div>}
    </Card>
  )
}
