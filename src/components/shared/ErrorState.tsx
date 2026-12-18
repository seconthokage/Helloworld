import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/hooks/useT'

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t } = useT()
  return (
    <div role="alert" className="flex flex-col items-center justify-center rounded-xl border px-6 py-16 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
        <TriangleAlert className="size-5" aria-hidden />
      </div>
      <p className="max-w-md text-sm">{message ?? t('common.error')}</p>
      {onRetry && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}
