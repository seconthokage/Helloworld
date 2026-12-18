import type { CSSProperties } from 'react'
import { useT } from '@/hooks/useT'
import { RestaurantAvatar } from '@/features/restaurants/RestaurantAvatar'

interface Props { name: string; description: string; logo: string | null; cover: string | null; primary: string; secondary: string }

/** Public restaurant header as customers will see it, rendered with the unsaved values. */
export function BrandingPreview({ name, description, logo, cover, primary, secondary }: Props) {
  const { t, formatMoney } = useT()
  const vars = { '--primary': primary, '--primary-foreground': '#ffffff', '--ring': primary, '--background': secondary } as CSSProperties
  return (
    <div className="theme-customer overflow-hidden rounded-xl border bg-background text-foreground" style={vars} aria-label={t('r.settings.branding.preview')}>
      <div className="h-28 w-full" style={{ background: cover ? undefined : primary }}>
        {cover && <img src={cover} alt="" className="size-full object-cover" />}
      </div>
      <div className="px-4 pb-4">
        <div className="-mt-8 flex items-end gap-3">
          <RestaurantAvatar restaurant={{ name: name || '?', logo_url: logo, primary_color: primary }} className="size-16 rounded-xl border-2 border-background text-2xl" />
        </div>
        <h3 className="mt-2 text-lg font-bold">{name}</h3>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        <div className="mt-4 rounded-lg border bg-card p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{t('r.settings.branding.dish')}</div>
              <div className="truncate text-xs text-muted-foreground">{t('r.settings.branding.dishText')}</div>
              <div className="tnum mt-1 text-sm font-semibold">{formatMoney(45000)}</div>
            </div>
            <span className="inline-flex h-8 shrink-0 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground">{t('r.settings.branding.orderBtn')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
