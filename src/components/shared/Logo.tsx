import { cn } from '@/lib/utils'
import { usePublicBranding } from '@/features/branding/hooks'

const sizes = { sm: 'text-sm', md: 'text-lg', lg: 'text-3xl' } as const
const squares = { sm: 'size-1.5', md: 'size-1.5', lg: 'size-2.5' } as const
const images = { sm: 'h-5', md: 'h-7', lg: 'h-12' } as const

/** Platform logo (white-label): the uploaded image when set, otherwise the platform name as a wordmark. */
export function Logo({ size = 'md', showSlogan = false, className }: { size?: keyof typeof sizes; showSlogan?: boolean; className?: string }) {
  const { name, slogan, logo_url } = usePublicBranding()
  return (
    <div className={cn('inline-flex flex-col', className)}>
      {logo_url ? (
        <img src={logo_url} alt={name} className={cn('w-auto max-w-40 object-contain', images[size])} />
      ) : (
        <span className={cn('inline-flex items-center gap-2 font-bold uppercase tracking-[0.18em]', sizes[size])}>
          <span aria-hidden className={cn('rounded-[1px] bg-accent', squares[size])} />
          {name}
        </span>
      )}
      {showSlogan && <span className="mt-1 text-xs text-muted-foreground">{slogan}</span>}
    </div>
  )
}
