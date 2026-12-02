import type { ReactNode } from 'react'

/** One type in a stacked column: its share of every column. */
export type ColumnSeries = {
  /** Names the type in the legend and the tooltip. */
  name: string
  /** One per column, in the same order as `labels`. */
  values: readonly number[]
  /**
   * Any CSS colour, such as `var(--color-success)`. The library has no palette
   * for this: pick hues that read apart, in light and in dark.
   */
  color: string
}

type ColumnChartBase = {
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  /** One per column, along the foot. Long runs write every few. */
  labels: readonly string[]
  /** The plot's height in pixels. Default 160. */
  height?: number
}

/** One bar a day, in the accent. */
type SingleColumns = {
  values: readonly number[]
  /** A share of each column drawn solid, the rest faint: one type out of the total. */
  part?: readonly number[]
  /** The tooltip for a column. */
  describe: (index: number) => ReactNode
  series?: undefined
  legend?: undefined
}

/** Each column split into types, stacked in the order given, the first at the foot. */
type StackedColumns = {
  series: readonly ColumnSeries[]
  /**
   * The tooltip for a column. By default it gives the column's label and total,
   * then each type, the top of the stack first.
   */
  describe?: (index: number) => ReactNode
  /** Draw a key for the types above the plot. Default true. */
  legend?: boolean
  values?: undefined
  part?: undefined
}

export type ColumnChartProps = ColumnChartBase & (SingleColumns | StackedColumns)
