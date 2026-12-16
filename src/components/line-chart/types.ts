import type { ReactNode } from 'react'
import type { ChartHeight, Dash } from '../chart-kit'

export type LineSeries = {
  name: string
  values: readonly number[]
  /** How the line is drawn, so series differ without a second hue. */
  dash?: Dash
  /**
   * Any CSS colour, such as `var(--color-success)` for a target. Default: the
   * accent. Keep status colours for lines that mean a status — a target, a
   * limit — and keep the dash too, so colour is never the only difference.
   */
  color?: string
}

export type LineKeyProps = {
  /** The same dash as the series it names. Defaults to `solid`. */
  dash?: LineSeries['dash']
  /** The same colour as the series it names. Defaults to the accent. */
  color?: string
}

export type LineChartProps = {
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  series: LineSeries[]
  /** One per value, along the foot. Five of them are written out at most. */
  labels: readonly string[]
  /** The bottom of the y axis. */
  min: number
  /** The top of the y axis. */
  max: number
  /** Gridlines and their labels. */
  ticks: readonly number[]
  /** A value as the y axis and the read-out write it. */
  format: (value: number) => string
  /** What the y axis measures, up its side and reading bottom to top, such as `Questions`. */
  yTitle?: string
  /** What the labels along the foot stand for, centred under them, such as `Day`. */
  xTitle?: string
  /** A value as the read-out writes it, when it says more than the axis, such as a unit. Default: `format`. */
  readout?: (value: number) => string
  /**
   * The plot's height in pixels, or `'fill'` for whatever its parent's height
   * leaves after the labels. Default 180, or 140 drawn compact.
   */
  height?: ChartHeight
  /** Shades under a single line. */
  area?: boolean
  /**
   * Each series sits on the one before, from zero: bands filled in each
   * series' `color` (default: the series colours in order), the first at the
   * foot, with a hairline gap between them. No value may be below
   * zero. The read-out gives each series, the top first, then their total.
   * `dash` and `area` are not drawn.
   */
  stacked?: boolean
  /** Names the stacked read-out's total. Default `Total`. */
  totalLabel?: string
  /** A marker on the last point of the first line. */
  endMarker?: boolean
  /** Shown in the plot's place when there are no labels or no series. Default `No data to show`. */
  empty?: ReactNode
}
