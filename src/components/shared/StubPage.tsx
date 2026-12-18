import { Hammer } from 'lucide-react'
import { useT } from '@/hooks/useT'
import type { TKey } from '@/lib/i18n'
import { EmptyState } from './EmptyState'
import { PageHeader } from './PageHeader'

export function StubPage({ title, phase }: { title: TKey; phase: 'phase.p1b' | 'phase.next' | 'phase.p3' | 'phase.p4' | 'phase.p5' }) {
  const { t } = useT()
  return (
    <>
      <PageHeader title={t(title)} />
      <EmptyState icon={Hammer} title={t('phase.soon')} description={t(phase)} />
    </>
  )
}
