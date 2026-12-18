import type { CSSProperties } from 'react'

export const chartTheme = {
  series: '#D6A85C',
  seriesAlt: '#7AA2D6',
  grid: 'rgba(255,255,255,0.06)',
  axis: '#A1A1AA',
  strokeWidth: 2,
  tooltip: {
    contentStyle: {
      background: '#202429',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 8,
      color: '#F5F5F5',
      fontSize: 12,
    } satisfies CSSProperties,
    labelStyle: { color: '#A1A1AA' } satisfies CSSProperties,
    cursor: { stroke: 'rgba(255,255,255,0.16)' },
  },
  axisProps: { stroke: '#A1A1AA', fontSize: 12, tickLine: false, axisLine: false },
} as const
