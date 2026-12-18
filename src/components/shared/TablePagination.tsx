import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/hooks/useT'

export function TablePagination({ page, pageSize, total, onPageChange }: { page: number; pageSize: number; total: number; onPageChange: (p: number) => void }) {
  const { t } = useT()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span className="tnum">{t('common.totalItems', { total })}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label={t('common.previous')} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft />
        </Button>
        <span className="tnum min-w-14 text-center">{t('common.pageOf', { page, pages })}</span>
        <Button variant="outline" size="icon" aria-label={t('common.next')} disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
