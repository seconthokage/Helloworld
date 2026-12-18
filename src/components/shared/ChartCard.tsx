import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useT } from '@/hooks/useT'
import type { Range } from '@/services/types'

const ranges: Range[] = ['30d', '90d', '12m']

export interface ChartTable { headers: string[]; rows: ReactNode[][] }

export function ChartCard({ title, range, onRangeChange, table, children }: { title: string; range?: Range; onRangeChange?: (r: Range) => void; table?: ChartTable; children: ReactNode }) {
  const { t } = useT()
  const [showTable, setShowTable] = useState(false)
  return (
    <Card className="px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="flex items-center gap-2">
          {table && (
            <Button variant="ghost" size="sm" aria-pressed={showTable} onClick={() => setShowTable((v) => !v)}>
              {showTable ? t('sa.chart.showChart') : t('sa.chart.showTable')}
            </Button>
          )}
          {range && onRangeChange && (
            <Tabs value={range} onValueChange={(v) => onRangeChange(v as Range)}>
              <TabsList>
                {ranges.map((r) => (
                  <TabsTrigger key={r} value={r}>{t(`chart.range${r}` as 'chart.range30d')}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>
      </div>
      <div className="h-64">
        {showTable && table ? (
          <div className="h-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>{table.headers.map((h, i) => <TableHead key={i} className={i > 0 ? 'text-right' : undefined}>{h}</TableHead>)}</TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((r, i) => (
                  <TableRow key={i}>{r.map((c, j) => <TableCell key={j} className={j > 0 ? 'tnum text-right' : undefined}>{c}</TableCell>)}</TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : children}
      </div>
    </Card>
  )
}
