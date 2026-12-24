import type { ReactNode } from 'react'
import type { ChartHeight } from '../chart-kit'

export type PieSlice = {
  /** Names the slice in the key and the tooltip. */
  name: string
  /** Its amount. A slice of zero or less is left out. */
  value: number
}

export type PieChartLabels = {
  /** The slice the smallest parts fold into, past six. */
  other: string
  /** Under a donut's total. */
  total: string
  /** After the count of folded parts a tooltip does not name: `+12 more`. */
  more: string
}

export type PieChartProps = {
  className?: string
  /** Names the chart for a screen reader, with what it splits. */
  label: string
  /**
   * The parts of one whole. Drawn largest first, each in the next series
   * colour; past six, the smallest fold into one grey "Other" slice.
   */
  slices: readonly PieSlice[]
  /** A ring rather than a pie, with the total written in the middle. Default false. */
  donut?: boolean
  /** Said after a value in the tooltip and a donut's total, such as `tickets`, or `%`. */
  unit?: string
  /** How a value is written. Default: grouped digits. */
  format?: (value: number) => string
  /**
   * The pie's width and height in pixels, or `'fill'` for the most its
   * parent's box holds beside the key (above it, in a narrow box). Default 168, or
   * 136 drawn compact.
   */
  size?: ChartHeight
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<PieChartLabels>
  /** Shown in the pie's place when no slice is above zero. Default `No data to show`. */
  empty?: ReactNode
}
