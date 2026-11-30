import type { ReactNode } from 'react'

export type ColumnChartProps = {
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  /** One per column, along the foot. Long runs write every few. */
  labels: readonly string[]
  values: readonly number[]
  /** A share of each column drawn solid, the rest faint: one type out of the total. */
  part?: readonly number[]
  /** The plot's height in pixels. Default 160. */
  height?: number
  /** The tooltip for a column. */
  describe: (index: number) => ReactNode
}
