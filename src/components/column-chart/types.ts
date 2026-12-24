import type { ReactNode } from 'react'
import type { ChartHeight } from '../chart-kit'
import type { LineSeries } from '../line-chart'

/** One type in a stacked column: its share of every column. */
export type ColumnSeries = {
  /** Names the type in the legend and the tooltip. */
  name: string
  /** One per column, in the same order as `labels`. */
  values: readonly number[]
  /**
   * Any CSS colour, such as `var(--color-success)`. Default: the series
   * colours in order (`--color-series-1` on), which read apart in light and
   * dark and for colour-blind readers.
   */
  color?: string
}

type ColumnChartBase = {
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  /** One per column, along the foot. Long runs write every few. */
  labels: readonly string[]
  /**
   * The plot's height in pixels, or `'fill'` for whatever its parent's height
   * leaves after the key and the labels. Default 160, or 128 drawn compact.
   */
  height?: ChartHeight
  /**
   * Gridlines, from zero up; the last is the top of the axis. Default: zero,
   * half and the top, with the top the tallest column rounded up to even.
   */
  ticks?: readonly number[]
  /** A gridline's value as the axis writes it. Default: the number as is. */
  format?: (value: number) => string
  /** What the y axis measures, up its side and reading bottom to top, such as `Tickets closed`. */
  yTitle?: string
  /** What the columns stand for, centred under their labels, such as `Week`. */
  xTitle?: string
  /**
   * A line over the columns, on the same axis: a running average, a target.
   * One value per column, from zero up. Drawn in `--color-ink-strong` unless it
   * has a `color`, with a ring of the surface where it crosses a column, and
   * named in the key.
   */
  line?: LineSeries
  /** Shown in the plot's place when there are no columns. Default `No data to show`. */
  empty?: ReactNode
}

/** One bar a day, in the accent. */
type SingleColumns = {
  /** One figure a column, oldest or first on the left. */
  values: readonly number[]
  /** Names the bars in the key, which is drawn when there is a `line`. */
  name?: string
  /** A share of each column drawn solid, the rest faint: one type out of the total. */
  part?: readonly number[]
  /** The tooltip for a column. */
  describe: (index: number) => ReactNode
  /** Not with `values`: that is the single-series shape. */
  series?: undefined
  /** Only for stacked columns. */
  legend?: undefined
}

/** Each column split into types, stacked in the order given, the first at the foot. */
type StackedColumns = {
  /** The types each column is split into. */
  series: readonly ColumnSeries[]
  /**
   * The tooltip for a column. By default it gives the column's label and total,
   * then each type, the top of the stack first.
   */
  describe?: (index: number) => ReactNode
  /** Draw a key for the types (and the line) above the plot. Default true. */
  legend?: boolean
  /** Not with `series`. */
  values?: undefined
  /** Not with `series`. */
  part?: undefined
  /** Not with `series`. */
  name?: undefined
}

export type ColumnChartProps = (ColumnChartBase & (SingleColumns | StackedColumns)) & {
  className?: string
}
