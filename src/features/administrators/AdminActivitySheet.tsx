import { History } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { TablePagination } from '@/components/shared/TablePagination'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useActionLabel } from '@/features/activity/ActivityLabel'
import { useT } from '@/hooks/useT'
import { useAdminActivity } from './hooks'

function List({ userId }: { userId: string }) {
  const { t, formatDate } = useT()
  const label = useActionLabel()
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useAdminActivity(userId, page)
  if (isError) return <div className="px-4"><ErrorState onRetry={() => refetch()} /></div>
  if (isLoading || !data) return <div className="space-y-2 px-4" aria-busy="true">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
  if (!data.items.length) return <div className="px-4"><EmptyState icon={History} title={t('sa.adm.activityEmpty')} description={t('sa.adm.activityEmptyText')} /></div>
  return (
    <div className="flex-1 overflow-y-auto px-4">
      <ol className="divide-y rounded-xl border">
        {data.items.map((a) => (
          <li key={a.id} className="p-3">
            <div className="text-sm font-medium">{label(a.action)}</div>
            <div className="tnum text-xs text-muted-foreground">{a.actor_name} · {formatDate(a.created_at, true)}</div>
          </li>
        ))}
      </ol>
      <TablePagination page={page} pageSize={8} total={data.total} onPageChange={setPage} />
    </div>
  )
}

export function AdminActivitySheet({ user, onClose }: { user: { id: string; name: string } | null; onClose: () => void }) {
  const { t } = useT()
  return (
    <Sheet open={!!user} onOpenChange={(o) => { if (!o) onClose() }}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('sa.adm.activityTitle', { name: user?.name ?? '' })}</SheetTitle>
          <SheetDescription className="sr-only">{t('sa.adm.actActivity')}</SheetDescription>
        </SheetHeader>
        {user && <List key={user.id} userId={user.id} />}
      </SheetContent>
    </Sheet>
  )
}
