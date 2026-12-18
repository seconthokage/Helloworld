import { cloneElement, type ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useT } from '@/hooks/useT'

/** UX only: disables the child with an explanation when the user lacks the permission. The service layer enforces regardless. */
export function Gate({ allowed, children }: { allowed: boolean; children: ReactElement<{ disabled?: boolean }> }) {
  const { t } = useT()
  if (allowed) return children
  return (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{cloneElement(children, { disabled: true })}</TooltipTrigger>
      <TooltipContent>{t('sa.adm.noPerm')}</TooltipContent>
    </Tooltip>
  )
}
