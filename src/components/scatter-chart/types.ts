import type { ReactNode } from 'react'
import type { ChartHeight } from '../chart-kit'

/** One point: where it sits, and what it is when it is one thing, such as a team. */
export type ScatterPoint = {
  x: number
  y: number
  /** Names the point in its tooltip, over its series. */
  label?: string
}

/** One kind of point: its own colour and shape, named in the key. */
export type ScatterSeries = {
  name: string
  points: readonly ScatterPoint[]
}

/** One axis of the plot. */
export type ScatterAxis = {
  /** Gridlines, low to high; the first and last are the ends of the axis. */
  ticks: readonly number[]
  /** What the axis measures, such as `First reply (hours)`. Written by the axis and in the tooltip. */
  title?: string
  /** A value as the axis writes it. Default: the number with thousands separated. */
  format?: (value: number) => string
  /** A value as the tooltip writes it, when it says more than the axis, such as a unit. Default: `format`. */
  readout?: (value: number) => string
}

export type ScatterChartProps = {
  className?: string
  /** Names the chart for a screen reader, with what it shows. */
  label: string
  /**
   * Up to three series, each in the next series colour and its own shape —
   * circle, square, diamond — so none is told apart by colour alone. Past
   * three, colours that must all read apart from one another run out: split
   * the chart or fold the rest together. A fourth is not drawn.
   */
  series: readonly ScatterSeries[]
  /** The axis along the foot. */
  x: ScatterAxis
  /** The axis up the side. */
  y: ScatterAxis
  /**
   * The plot's height in pixels, or `'fill'` for whatever its parent's height
   * leaves after the key and the axis labels. Default 220, or 176 drawn compact.
   */
  height?: ChartHeight
  /** The tooltip, in place of the default: the point's label or series, then x and y. */
  describe?: (point: ScatterPoint, series: ScatterSeries) => ReactNode
  /** Shown in the plot's place when there are no points. Default `No data to show`. */
  empty?: ReactNode
}
