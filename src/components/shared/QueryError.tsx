import { ErrorState } from '@/components/shared/ErrorState'
import { useT } from '@/hooks/useT'
import { ForbiddenError } from '@/services/errors'

/** ErrorState that explains missing permission instead of offering a pointless retry. */
export function QueryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useT()
  return error instanceof ForbiddenError ? <ErrorState message={t('r.noAccess')} /> : <ErrorState onRetry={onRetry} />
}
