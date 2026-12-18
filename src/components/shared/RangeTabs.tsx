import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useT } from '@/hooks/useT'
import type { Range } from '@/services/types'

const ranges: Range[] = ['30d', '90d', '12m']
export const parseRange = (v: string | null | undefined): Range => (ranges as string[]).includes(v ?? '') ? (v as Range) : '30d'

export function RangeTabs({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const { t } = useT()
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as Range)}>
      <TabsList>
        {ranges.map((r) => <TabsTrigger key={r} value={r}>{t(`chart.range${r}` as 'chart.range30d')}</TabsTrigger>)}
      </TabsList>
    </Tabs>
  )
}
