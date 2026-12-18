import { toast } from 'sonner'
import type { TKey } from '@/lib/i18n'
import { ForbiddenError, RuleError } from '@/services/errors'

type T = (key: TKey) => string

/** Maps service errors to a user-facing toast. Forbidden -> permission message; rule codes -> specific messages. */
export function toastError(t: T, e: unknown, fallback: TKey = 'sa.toast.error') {
  if (e instanceof ForbiddenError) return toast.error(t('errors.noPermission'))
  if (e instanceof RuleError) {
    const key = `sa.adm.err.${e.code}` as TKey
    const okey = `o.err.${e.code}` as TKey
    const msg = t(key) !== key ? t(key) : t(okey)
    return toast.error(msg === okey ? t(fallback) : msg)
  }
  return toast.error(t(fallback))
}
