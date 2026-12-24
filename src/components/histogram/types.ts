import type { ReactNode } from 'react'
import type { ChartHeight, Dash } from '../chart-kit'

/** A value picked out along the axis, such as a median or a 95th percentile. */
export type HistogramMark = {
  name: string
  value: number
  /** How its rule is drawn, so two marks differ by more than their place. */
  dash?: Dash
}

export type HistogramLabels = {
  /** Names a bin's count in its tooltip, such as `Answers`. */
  count: string
  /** Names a bin's part of the whole. */
  share: string
  /** A bin's heading, from its two edges as the axis writes them. */
  range: (from: string, to: string) => string
  /** The heading of an open-ended last bin. */
  orMore: (from: string) => string
}

export type HistogramProps = {
  className?: string
  /** Names the chart for a screen reader, with its headline numbers. */
  label: string
  /** How many fell in each bin, the lowest first. The bins are all one width. */
  counts: readonly number[]
  /** How wide a bin is, in the units of the x axis. */
  binWidth: number
  /** Where the first bin begins. Default 0. */
  start?: number
  /** The last bin also holds everything above it: its end of the axis reads `7 s+`. */
  openEnded?: boolean
  /**
   * Values ruled across the plot and named. Work them out from the raw data:
   * bins are too coarse to. One outside the axis is not drawn.
   */
  marks?: readonly HistogramMark[]
  /** A value along the x axis, such as `2 s`. Default: the number, grouped. */
  format?: (value: number) => string
  /** A count, on the y axis and in the tooltip. Default: the number, grouped. */
  formatCount?: (count: number) => string
  /** What the y axis measures, up its side. */
  yTitle?: string
  /** What the x axis measures, centred under it. */
  xTitle?: string
  /**
   * The plot's height in pixels, or `'fill'` for whatever its parent's height
   * leaves after the labels. Default 160, or 128 drawn compact.
   */
  height?: ChartHeight
  /** Shown in the plot's place when there is nothing counted. Default `No data to show`. */
  empty?: ReactNode
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<HistogramLabels>
}
