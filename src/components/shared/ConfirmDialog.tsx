import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useT } from '@/hooks/useT'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel?: string
  destructive?: boolean
  requireReason?: boolean
  /** Throw to keep the dialog open. */
  onConfirm: (reason: string) => Promise<unknown> | unknown
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, destructive, requireReason, onConfirm }: Props) {
  const { t } = useT()
  const [busy, setBusy] = useState(false)
  const schema = z.object({ reason: requireReason ? z.string().trim().min(5, t('confirm.reasonTooShort')) : z.string() })
  const form = useForm<{ reason: string }>({ resolver: zodResolver(schema), defaultValues: { reason: '' } })

  const submit = form.handleSubmit(async (v) => {
    setBusy(true)
    try {
      await onConfirm(v.reason.trim())
      onOpenChange(false)
      form.reset()
    } catch {
      /* caller shows the error toast; keep dialog open */
    } finally {
      setBusy(false)
    }
  })

  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) form.reset() } }}>
      <AlertDialogContent>
        <form onSubmit={submit} className="contents">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
          </AlertDialogHeader>
          {requireReason && (
            <div className="space-y-2">
              <Label htmlFor="confirm-reason">{t('confirm.reasonLabel')}</Label>
              <Textarea id="confirm-reason" rows={3} aria-invalid={!!form.formState.errors.reason} {...form.register('reason')} />
              {form.formState.errors.reason && <p className="text-sm text-destructive">{form.formState.errors.reason.message}</p>}
            </div>
          )}
          <AlertDialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={busy}>{confirmLabel ?? t('common.confirm')}</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
