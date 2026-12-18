import { Copy, Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useT } from '@/hooks/useT'
import type { RestaurantTable } from '@/types/db'
import { downloadBlob, fileSafe, qrCardPng, qrDataUrl, tableUrl } from './qr'

export function QrDialog({ table, slug, restaurantName, onClose }: { table: RestaurantTable | null; slug: string; restaurantName: string; onClose: () => void }) {
  const { t } = useT()
  const [src, setSrc] = useState('')
  const url = table ? tableUrl(slug, table.id) : ''
  useEffect(() => {
    let live = true
    setSrc('')
    if (url) void qrDataUrl(url).then((s) => { if (live) setSrc(s) })
    return () => { live = false }
  }, [url])
  const download = async () => {
    if (!table) return
    try { downloadBlob(await qrCardPng(url, table.name, restaurantName), `${slug}-${fileSafe(table.name)}.png`) } catch { toast.error(t('sa.toast.error')) }
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success(t('o.tables.copied')) } catch { toast.error(t('sa.toast.error')) }
  }
  return (
    <Dialog open={!!table} onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('o.tables.qrTitle', { name: table?.name ?? '' })}</DialogTitle>
          <DialogDescription className="break-all">{url}</DialogDescription>
        </DialogHeader>
        <div className="mx-auto size-64 rounded-lg border bg-white p-2">{src && <img src={src} alt={t('o.tables.qrAlt', { name: table?.name ?? '' })} className="size-full" />}</div>
        <DialogFooter>
          <Button variant="outline" onClick={copy}><Copy /> {t('o.tables.copyLink')}</Button>
          <Button onClick={download} disabled={!src}><Download /> {t('o.tables.downloadPng')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
