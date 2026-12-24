import type { ReactNode } from 'react'

export type HeatmapLabels = {
  /** A cell's tooltip when it has no value. */
  noData: string
}

export type HeatmapProps = {
  className?: string
  /** Names the chart for a screen reader, with what it counts. */
  label: string
  /** One per row, down the left side. */
  rows: readonly string[]
  /** One per column, along the foot. Long runs write every few. */
  columns: readonly string[]
  /**
   * `values[row][column]`. `null` is a cell with no value: drawn as an empty
   * outline, never as the lightest shade, so missing never reads as low.
   */
  values: readonly (readonly (number | null)[])[]
  /** Said after each value, such as `tickets`, or `%` with no space. */
  unit?: string
  /** How a value is written, in the tooltip and the scale. Default: grouped digits. */
  format?: (value: number) => string
  /**
   * The values the lightest and darkest shades stand for. Default: the
   * smallest and largest value. Pass `[0, 100]` for a share, so 60 never looks
   * as dark as 100 just because it is the largest.
   */
  domain?: readonly [number, number]
  /**
   * The one hue the shades are drawn from, as any CSS colour. Default the
   * accent. More is darker in light mode and brighter in dark mode. Keep the
   * status colours for status: a heatmap of how much is not good or bad.
   */
  color?: string
  /** The tooltip for a cell. By default its row and column, then its value. */
  describe?: (row: number, column: number) => ReactNode
  /** Draw the scale, from the lightest shade to the darkest, above the plot. Default true. */
  legend?: boolean
  /** A cell's height in pixels. Default 24, or 20 drawn compact. */
  cellHeight?: number
  /** What the rows are, up the left side and reading bottom to top, such as `Day`. */
  yTitle?: string
  /** What the columns are, centred under their labels, such as `Hour`. */
  xTitle?: string
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<HeatmapLabels>
  /**
   * Shown in the grid's place when there is nothing to shade: no rows, no
   * columns, or no value in any cell. Default `No data to show`.
   */
  empty?: ReactNode
}
