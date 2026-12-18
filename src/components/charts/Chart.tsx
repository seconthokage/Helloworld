import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { chartTheme } from '@/components/shared/chartTheme'

export interface ChartSeries { key: string; label: string; color?: string }
export interface ChartProps {
  kind: 'area' | 'line' | 'bar' | 'hbar'
  data: Record<string, string | number>[]
  series: ChartSeries[]
  /** key of the category field (default "x") */
  xKey?: string
  format: (n: number) => string
  /** per-category colors (hbar single series) */
  colors?: string[]
  ariaLabel: string
}

const BG = '#202429'

export default function Chart({ kind, data, series, xKey = 'x', format, colors, ariaLabel }: ChartProps) {
  const multi = series.length > 1
  const color = (i: number) => series[i].color ?? (i === 0 ? chartTheme.series : chartTheme.seriesAlt)
  const tooltip = (
    <Tooltip
      contentStyle={chartTheme.tooltip.contentStyle}
      labelStyle={chartTheme.tooltip.labelStyle}
      itemStyle={{ color: '#F5F5F5' }}
      cursor={kind === 'bar' || kind === 'hbar' ? { fill: 'rgba(255,255,255,0.04)' } : chartTheme.tooltip.cursor}
      formatter={(v, name) => [format(Number(v)), String(name)]}
    />
  )
  const legend = multi ? <Legend wrapperStyle={{ fontSize: 12, color: chartTheme.axis }} /> : null
  const grid = <CartesianGrid stroke={chartTheme.grid} vertical={false} />
  const margin = { top: 8, right: 8, bottom: 0, left: 0 }
  const xAxis = <XAxis dataKey={xKey} {...chartTheme.axisProps} interval="preserveStartEnd" minTickGap={24} tick={{ fill: chartTheme.axis, fontSize: 12 }} />
  const yAxis = <YAxis {...chartTheme.axisProps} width={56} tickFormatter={(v: number) => compact(v)} tick={{ fill: chartTheme.axis, fontSize: 12 }} />

  let chart
  if (kind === 'hbar') {
    chart = (
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 48, bottom: 0, left: 8 }} barCategoryGap={6}>
        <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
        <XAxis type="number" hide />
        <YAxis type="category" dataKey={xKey} {...chartTheme.axisProps} width={110} tick={{ fill: chartTheme.axis, fontSize: 12 }} />
        {tooltip}
        <Bar animationDuration={250} dataKey={series[0].key} name={series[0].label} radius={[0, 4, 4, 0]} fill={color(0)} stroke={BG} strokeWidth={1}>
          {colors && data.map((_, i) => <Cell key={i} fill={colors[i]} />)}
          <LabelList dataKey={series[0].key} position="right" formatter={(v) => format(Number(v))} fill="#F5F5F5" fontSize={12} />
        </Bar>
      </BarChart>
    )
  } else if (kind === 'bar') {
    chart = (
      <BarChart data={data} margin={margin}>
        {grid}{xAxis}{yAxis}{tooltip}{legend}
        {series.map((s, i) => <Bar key={s.key} animationDuration={250} dataKey={s.key} name={s.label} fill={color(i)} radius={[4, 4, 0, 0]} stroke={BG} strokeWidth={1} />)}
      </BarChart>
    )
  } else if (kind === 'line') {
    chart = (
      <LineChart data={data} margin={margin}>
        {grid}{xAxis}{yAxis}{tooltip}{legend}
        {series.map((s, i) => <Line key={s.key} animationDuration={250} type="monotone" dataKey={s.key} name={s.label} stroke={color(i)} strokeWidth={chartTheme.strokeWidth} dot={false} activeDot={{ r: 4 }} />)}
      </LineChart>
    )
  } else {
    chart = (
      <AreaChart data={data} margin={margin}>
        {grid}{xAxis}{yAxis}{tooltip}{legend}
        {series.map((s, i) => <Area key={s.key} animationDuration={250} type="monotone" dataKey={s.key} name={s.label} stroke={color(i)} strokeWidth={chartTheme.strokeWidth} fill={color(i)} fillOpacity={0.12} dot={false} activeDot={{ r: 4 }} />)}
      </AreaChart>
    )
  }
  return (
    <div className="size-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">{chart}</ResponsiveContainer>
    </div>
  )
}

function compact(v: number) {
  const a = Math.abs(v)
  if (a >= 1_000_000_000) return `${+(v / 1_000_000_000).toFixed(1)}B`
  if (a >= 1_000_000) return `${+(v / 1_000_000).toFixed(1)}M`
  if (a >= 1_000) return `${+(v / 1_000).toFixed(0)}K`
  return String(v)
}
