import { Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryError'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useTables } from '@/features/orders/hooks'
import { qrDataUrl, tableUrl } from '@/features/orders/qr'
import { useMyRestaurant } from '@/features/restaurant/hooks'
import { useT } from '@/hooks/useT'

export default function TablesPrintPage() {
  const { t } = useT()
  const { data, isLoading, error, refetch } = useTables()
  const { data: r } = useMyRestaurant()
  const [qrs, setQrs] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!data || !r) return
    let live = true
    void Promise.all(data.filter((x) => x.is_active).map(async (x) => [x.id, await qrDataUrl(tableUrl(r.slug, x.id), 360)] as const)).then((e) => { if (live) setQrs(Object.fromEntries(e)) })
    return () => { live = false }
  }, [data, r])
  const active = (data ?? []).filter((x) => x.is_active)
  const ready = active.length > 0 && active.every((x) => qrs[x.id])
  const head = (
    <div className="print:hidden">
      <PageHeader title={t('o.tables.printTitle')} actions={<Button disabled={!ready} onClick={() => window.print()}><Printer /> {t('o.tables.print')}</Button>} />
    </div>
  )
  if (error) return <>{head}<QueryError error={error} onRetry={() => refetch()} /></>
  if (isLoading || !r) return <>{head}<Skeleton className="h-64 w-full" aria-busy="true" /></>
  return (
    <>
      <style>{'@media print { [class*="lg:pl-"] { padding-left: 0 !important } aside, header, nav { display: none !important } body, .theme-admin { background: #fff !important; color: #000 !important } @page { margin: 12mm } }'}</style>
      {head}
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3 print:grid-cols-2 print:gap-6">
        {active.map((x) => (
          <li key={x.id} className="break-inside-avoid rounded-xl border bg-white p-4 text-center text-black">
            <div className="text-lg font-bold">{r.name}</div>
            {qrs[x.id] ? <img src={qrs[x.id]} alt={t('o.tables.qrAlt', { name: x.name })} className="mx-auto my-2 size-48" /> : <Skeleton className="mx-auto my-2 size-48" />}
            <div className="text-2xl font-bold">{x.name}</div>
            <div className="text-xs">{t('o.tables.scanHint')}</div>
          </li>
        ))}
      </ul>
    </>
  )
}
