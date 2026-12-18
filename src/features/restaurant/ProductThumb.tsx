import { UtensilsCrossed } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Product image, or a quiet placeholder when none was uploaded. */
export function ProductThumb({ url, className }: { url: string | null; className?: string }) {
  return url ? (
    <img src={url} alt="" className={cn('size-10 shrink-0 rounded-lg object-cover', className)} />
  ) : (
    <span aria-hidden className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground', className)}>
      <UtensilsCrossed className="size-4" />
    </span>
  )
}
