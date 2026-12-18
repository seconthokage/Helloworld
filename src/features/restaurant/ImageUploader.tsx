import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import { ImageError, processImage, type ImageKind } from '@/lib/image'
import { cn } from '@/lib/utils'

/** Picks, validates and downsizes an image (client side). The result is a WebP data URL kept in the form until Save. */
export function ImageUploader({ kind, label, hint, value, onChange, onRemove, disabled, className }: {
  kind: ImageKind
  label: string
  hint?: string
  value: string | null
  onChange: (dataUrl: string) => void
  /** When set, the remove button calls this (e.g. to open a confirm dialog) instead of clearing directly. */
  onRemove: () => void
  disabled?: boolean
  className?: string
}) {
  const { t } = useT()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      onChange(await processImage(file, kind))
    } catch (e) {
      toast.error(t(`r.img.err_${e instanceof ImageError ? e.code : 'decode'}` as TKey))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="text-sm font-medium">{label}</div>
      <div className="flex items-center gap-3">
        <div className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted text-muted-foreground', kind === 'cover' ? 'h-20 w-36' : 'size-20')}>
          {value ? <img src={value} alt="" className="size-full object-cover" /> : <ImagePlus className="size-6" aria-hidden />}
        </div>
        <div className="flex flex-col items-start gap-2">
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => pick(e.target.files?.[0])} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" disabled={disabled || busy} onClick={() => input.current?.click()}>
              <ImagePlus /> {value ? t('r.img.replace') : t('r.img.upload')}
            </Button>
            {value && <Button type="button" variant="ghost" size="sm" disabled={disabled || busy} onClick={onRemove}><Trash2 /> {t('r.img.remove')}</Button>}
          </div>
          <p className="text-xs text-muted-foreground">{hint ?? t('r.img.hint')}</p>
        </div>
      </div>
    </div>
  )
}
