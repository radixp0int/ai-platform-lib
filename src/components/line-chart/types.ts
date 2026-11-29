export type LineSeries = {
  name: string
  values: readonly number[]
  /** How the line is drawn, so series differ without a second hue. */
  dash?: 'solid' | 'dashed' | 'dotted'
}

export type LineKeyProps = {
  /** The same dash as the series it names. Defaults to `solid`. */
  dash?: LineSeries['dash']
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
  /** The plot's height in pixels. Default 180. */
  height?: number
  /** Shades under a single line. */
  area?: boolean
  /** A marker on the last point of the first line. */
  endMarker?: boolean
}
