import type { DownloadControls } from '../../primitives/download-button'

/**
 * A heatmap, as the JSON body of a ```chart fence. `values[row][column]`, one
 * array per row, each as long as `columns`; `null` is a cell with no value.
 */
export type HeatmapSpec = {
  type: 'heatmap'
  /** Shown above the chart, and the chart's name for a screen reader. */
  title?: string
  rows: string[]
  columns: string[]
  values: (number | null)[][]
  /** Said after each value, such as `tickets`, or `%`. */
  unit?: string
  /** The values the lightest and darkest shades stand for. Default: the smallest and largest. */
  domain?: [number, number]
  /** What the columns are, centred under their labels, such as `Hour`. */
  x?: AxisSpec
  /** What the rows are, up the left side, such as `Day`. */
  y?: AxisSpec
}

/** One named run of values, one per label. */
export type ChartSeries = {
  name: string
  values: number[]
}

/**
 * Bars from zero, one per label: `"type": "column"` (or `"bar"`). The source
 * gives `values` for one series, or `series` for up to three, which stack in
 * the order given, the first at the foot. No value may be below zero. `line`
 * draws a line over the bars on the same axis, and `"horizontal": true` lays
 * one series of bars on its side, each value written beside its bar.
 */
export type ColumnSpec = {
  type: 'column'
  title?: string
  labels: string[]
  /** One series reads as `values` in the source, named `name`, or after the title. */
  series: ChartSeries[]
  unit?: string
  /** A line over the bars, on the same axis: an average, a target. From zero up. */
  line?: LineSeriesSpec
  /** Bars on their side: one series, no line, and no label twice. */
  horizontal?: boolean
  /** What the labels along the foot stand for. Not drawn on its side: a list has no axes. */
  x?: AxisSpec
  /** What the bars measure. Not drawn on its side: a list has no axes. */
  y?: AxisSpec
}

/**
 * A line's colour, for a line that means a status: `green` for a target,
 * `red` for a limit. The theme's success and danger colours, in light and
 * dark. Any other value is drawn in the accent.
 */
export type LineColor = 'green' | 'red'

/** A line: a series, and optionally its colour. */
export type LineSeriesSpec = ChartSeries & { color?: LineColor }

/** What an axis measures, said beside it. Scatter plots may also give a `unit`: see `ScatterAxisSpec`. */
export type AxisSpec = { title?: string }

/**
 * Lines over a run of labels: `"type": "line"`, with `values` for one line or
 * `series` for up to three, told apart by their dash. A series may also take
 * a `color`.
 */
export type LineSpec = {
  type: 'line'
  title?: string
  labels: string[]
  /** One series reads as `values` in the source, named `name`, or after the title. */
  series: LineSeriesSpec[]
  unit?: string
  /**
   * The range the y axis covers at least, rounded out to tidy gridlines, and
   * every value must fall inside it. Default: from zero (or the lowest value,
   * below zero) to the highest.
   */
  domain?: [number, number]
  /** What the labels along the foot stand for. */
  x?: AxisSpec
  /** What the lines measure. */
  y?: AxisSpec
}

/**
 * Bands over a run of labels: `"type": "area"`, with `values` for one series,
 * shaded under its line, or `series` for up to three, which stack in the order
 * given, the first at the foot. Areas fill down to zero, so no value may be
 * below it.
 */
export type AreaSpec = {
  type: 'area'
  title?: string
  labels: string[]
  /** One series reads as `values` in the source, named `name`, or after the title. */
  series: ChartSeries[]
  unit?: string
  /** What the labels along the foot stand for. */
  x?: AxisSpec
  /** What the bands measure. */
  y?: AxisSpec
}

/**
 * One whole split into its parts: `"type": "pie"`, or `"donut"` for a ring
 * with the total in the middle. `labels` name the parts and `values` give
 * them, none below zero and no label twice. Past six parts, the smallest fold
 * into "Other".
 */
export type PieSpec = {
  type: 'pie'
  title?: string
  labels: string[]
  /** The one series of parts, named `name`, or after the title. */
  series: ChartSeries[]
  unit?: string
  donut: boolean
}

/** A scatter plot's axis: what it measures, and the unit its values are in. */
export type ScatterAxisSpec = {
  title?: string
  /** Said after each value in the tooltip; `%` sits against the number. */
  unit?: string
}

/** A point: both numbers, and a name when it is one thing, such as a team. */
export type ScatterPointSpec = { x: number; y: number; label?: string }

export type ScatterSeriesSpec = { name: string; points: ScatterPointSpec[] }

/**
 * Two measures of the same things: `"type": "scatter"`, with `points` for one
 * series or `series: [{ name, points }]` for up to three, each in its own
 * colour and shape. `x` and `y` may give each axis a `title` and a `unit`.
 */
export type ScatterSpec = {
  type: 'scatter'
  title?: string
  series: ScatterSeriesSpec[]
  x?: ScatterAxisSpec
  y?: ScatterAxisSpec
}

/** Every chart a ```chart fence can draw. */
export type ChartSpec = HeatmapSpec | ColumnSpec | LineSpec | AreaSpec | PieSpec | ScatterSpec

export type ChartBlockLabels = {
  drawing: string
  copy: string
  copied: string
  /** The button that saves the chart as a PNG. */
  download: string
  /** Said, and the button's name, once the file is saved. */
  downloaded: string
  /** Said, and the button's name, if the picture could not be made. */
  downloadFailed: string
  showChart: string
  showTable: string
  showSource: string
  chart: string
  table: string
  source: string
  error: string
  unsupported: (label: string) => string
  /** For more series than a chart can tell apart. */
  crowded: string
  noData: string
  /** In a chart's place, and the table's, when the source has nothing to draw. */
  empty: string
  /** The table's column of stacked totals, a stacked area's read-out, and a donut's middle. */
  total: string
  /** A pie's smallest parts, folded into one past six. */
  other: string
  /** After the count of those parts a pie's tooltip does not name: `+12 more`. */
  more: string
}

export type ChartBlockProps = (DownloadControls & {
  /** The caption over the block. Default: the chart's kind, such as Heatmap. */
  label?: string
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<ChartBlockLabels>
  /** The fence's body: one JSON object with a `type`. */
  code: string
  /**
   * The fence is still open. JSON can't be drawn until it is whole, so the
   * block holds a fixed-size placeholder until the fence closes, and nothing
   * is reported as an error before then.
   */
  streaming?: boolean
  /**
   * The download button on a drawn chart. On by default, saving a PNG named
   * for the chart's title. Pass a string to name the file, or `false` to leave
   * the button out. `onDownload` and its companions let the host act on the
   * picture or change how it is made.
   */
  download?: boolean | string
  /**
   * Where the chart's title sits over it: `center` (the default), `start` or
   * `end`. The table view's caption is not moved.
   */
  titleAlign?: 'start' | 'center' | 'end'
}) & { className?: string }
