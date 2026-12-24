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

/**
 * Values the first line is banded up to, such as its 95th percentile over a
 * median: the room between the two is shaded in the line's colour.
 */
export type LineBand = {
  /** What the band's top is, in the read-out: `95th percentile`. */
  name: string
  values: readonly number[]
  /** The band in the key. Default `<first series> to <name>`. */
  keyName?: string
}

/**
 * A strip under the chart that moves and resizes the part of a longer run it
 * shows. The chart doesn't cut the data itself: on a new window, give it the
 * points for that window, at whatever fineness suits its length.
 */
export type LineBrush = {
  /** The whole span, drawn small in the strip: any number of values, evenly spaced. */
  overview: readonly number[]
  /** The part shown, as fractions of the whole span: `[0.9, 1]` is its last tenth. */
  window: readonly [number, number]
  /** The window was moved: called when a drag is let go, and on each key press. */
  onWindowChange: (window: [number, number]) => void
  /** The narrowest the window goes, as a fraction of the whole. Default 0.01. */
  minWindow?: number
  /** A position in the span as a screen reader says it, such as a date. Default a percentage. */
  formatPosition?: (fraction: number) => string
  /** Names the window. Default `Range shown`. */
  label?: string
  /** Names the window's left end. Default `Start of range`. */
  startLabel?: string
  /** Names the window's right end. Default `End of range`. */
  endLabel?: string
}

export type LineKeyProps = {
  className?: string
  /** The same dash as the series it names. Defaults to `solid`. */
  dash?: LineSeries['dash']
  /** The same colour as the series it names. Defaults to the accent. */
  color?: string
}

export type LineChartProps = {
  className?: string
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  /** The lines, one value per point along the foot. */
  series: LineSeries[]
  /** One per value, along the foot. As many are written out as fit. */
  labels: readonly string[]
  /** The read-out's heading for each value, when it says more than the label, such as the time. Default: `labels`. */
  titles?: readonly string[]
  /**
   * Shades from the first line up to these values, and draws a key naming the
   * lines and the band. Not drawn when `stacked`.
   */
  band?: LineBand
  /** A strip under the chart that picks the part of a longer run to show. */
  brush?: LineBrush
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
