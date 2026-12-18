import { useT } from '@/hooks/useT'
import { activityLabelKey } from './utils'

export function useActionLabel() {
  const { t } = useT()
  return (action: string) => {
    const k = activityLabelKey(action)
    return k ? t(k) : action
  }
}
