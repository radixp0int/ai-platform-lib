import type {
  AreaSpec,
  AxisSpec,
  ChartSpec,
  ColumnSpec,
  HeatmapSpec,
  LineColor,
  LineSeriesSpec,
  LineSpec,
  PieSpec,
  ScatterAxisSpec,
  ScatterPointSpec,
  ScatterSeriesSpec,
  ScatterSpec,
} from './types'

/** What each `type` is called. The rest past the drawable ones are named so the reader is told plainly. */
const KINDS: Record<string, string> = {
  heatmap: 'Heatmap',
  column: 'Bar chart',
  bar: 'Bar chart',
  line: 'Line chart',
  area: 'Area chart',
  pie: 'Pie chart',
  donut: 'Donut chart',
  scatter: 'Scatter plot',
  bubble: 'Bubble chart',
  funnel: 'Funnel chart',
  radar: 'Radar chart',
  treemap: 'Treemap',
}

/**
 * The most series one chart tells apart: three dashes of a line, and three
 * colours of a scatter plot, where every pair of points can meet.
 */
export const MAX_SERIES = 3

/**
 * The most layers a stack of bars or areas takes: six series colours side by
 * side stay apart, and past six a key is too long to match by eye.
 */
export const MAX_STACK = 6

export type ChartParse =
  | { ok: true; spec: ChartSpec }
  /**
   * `syntax`: not JSON. `unsupported`: a `type` this block can't draw.
   * `shape`: a known type whose fields don't fit it, such as a row of values
   * shorter than the columns. `crowded`: more series than it can tell apart.
   */
  | { ok: false; reason: 'syntax' | 'unsupported' | 'shape' | 'crowded' }

/**
 * The chart's kind, read from source that may still be arriving: a `"type"`
 * is usually among the first things written, long before the JSON is whole.
 */
export function describeChart(code: string): string {
  const type = /"type"\s*:\s*"([^"]+)"/.exec(code)?.[1]
  return type && Object.hasOwn(KINDS, type) ? KINDS[type] : 'Chart'
}

/** Reads a ```chart fence's body, refusing anything that would draw a misleading chart. */
export function parseChart(code: string): ChartParse {
  let data: unknown
  try {
    data = JSON.parse(code)
  } catch {
    return { ok: false, reason: 'syntax' }
  }
  if (!isRecord(data) || typeof data.type !== 'string') return { ok: false, reason: 'shape' }
  // Own keys only: `constructor` or `valueOf` would otherwise read as a kind.
  const read = Object.hasOwn(READERS, data.type) ? READERS[data.type] : undefined
  if (!read) return { ok: false, reason: 'unsupported' }
  const spec = read(data)
  if (spec === 'crowded') return { ok: false, reason: 'crowded' }
  return spec ? { ok: true, spec } : { ok: false, reason: 'shape' }
}

type Reader = (data: Record<string, unknown>) => ChartSpec | 'crowded' | null

const READERS: Record<string, Reader> = {
  heatmap: (data) => heatmap(data),
  column: (data) => columns(data),
  bar: (data) => columns(data),
  line: (data) => line(data),
  area: (data) => area(data),
  pie: (data) => pie(data, false),
  donut: (data) => pie(data, true),
  scatter: (data) => scatter(data),
}

/**
 * Strict on purpose: a ragged row or a value that isn't a number would shift
 * every cell after it, and a chart that looks right but is wrong is worse than
 * its source.
 */
function heatmap(data: Record<string, unknown>): HeatmapSpec | null {
  const { title, rows, columns, values, unit, domain } = data
  // No rows or columns is a chart with nothing to draw, not an error.
  if (!isStrings(rows) || !isStrings(columns)) return null
  if (!Array.isArray(values) || values.length !== rows.length) return null
  const fits = values.every(
    (row) =>
      Array.isArray(row) &&
      row.length === columns.length &&
      row.every((v) => v === null || isNumber(v)),
  )
  if (!fits) return null
  if (title !== undefined && typeof title !== 'string') return null
  if (unit !== undefined && typeof unit !== 'string') return null
  const axes = axisTitles(data)
  if (!axes) return null
  if (
    domain !== undefined &&
    !(
      Array.isArray(domain) &&
      domain.length === 2 &&
      domain.every(isNumber) &&
      domain[0] < domain[1]
    )
  )
    return null
  return {
    type: 'heatmap',
    title,
    rows,
    columns,
    values: values as (number | null)[][],
    unit,
    domain: domain as [number, number] | undefined,
    ...axes,
  }
}

/** Bars start at zero, so a value below it has nowhere honest to go. */
function columns(data: Record<string, unknown>): ColumnSpec | 'crowded' | null {
  const read = runs(data, MAX_STACK)
  if (!read || read === 'crowded') return read
  const below = (values: number[]) => values.some((v) => v < 0)
  if (read.series.some((s) => below(s.values))) return null
  // Bars stack in shades of the accent; a colour is for lines.
  const axes = axisTitles(data)
  if (!axes) return null
  const spec: ColumnSpec = {
    type: 'column',
    ...read,
    ...axes,
    series: read.series.map(({ name, values }) => ({ name, values })),
  }
  if (data.line !== undefined) {
    const line = entry(data.line)
    if (!line || line.values.length !== read.labels.length || below(line.values)) return null
    if (read.series.some((s) => s.name === line.name)) return null
    spec.line = line
  }
  if (data.horizontal !== undefined) {
    if (typeof data.horizontal !== 'boolean') return null
    // On its side a chart is a list: a row a label, one bar each.
    const unique = new Set(read.labels).size === read.labels.length
    if (data.horizontal && (spec.series.length > 1 || spec.line || !unique)) return null
    if (data.horizontal) spec.horizontal = true
  }
  return spec
}

/** A domain is an axis the lines must fit: a value outside it would be drawn off the plot. */
function line(data: Record<string, unknown>): LineSpec | 'crowded' | null {
  const read = runs(data)
  if (!read || read === 'crowded') return read
  // One label is a point, not a line; none is a line with nothing to draw.
  if (read.labels.length === 1) return null
  const { domain } = data
  const axes = axisTitles(data)
  if (!axes) return null
  if (domain === undefined) return { type: 'line', ...read, ...axes }
  if (!(isNumbers(domain) && domain.length === 2 && domain[0] < domain[1])) return null
  const [lo, hi] = domain
  if (read.series.some((s) => s.values.some((v) => v < lo || v > hi))) return null
  return { type: 'line', ...read, ...axes, domain: [lo, hi] }
}

/** Areas fill down to zero, and a stack piles each series on the last: nothing may be below zero. */
function area(data: Record<string, unknown>): AreaSpec | 'crowded' | null {
  const read = runs(data, MAX_STACK)
  if (!read || read === 'crowded') return read
  if (read.labels.length === 1) return null
  if (read.series.some((s) => s.values.some((v) => v < 0))) return null
  const axes = axisTitles(data)
  if (!axes) return null
  // Bands stack in shades of the accent, as bars do.
  return {
    type: 'area',
    ...read,
    ...axes,
    series: read.series.map(({ name, values }) => ({ name, values })),
  }
}

/**
 * Parts of one whole: one series, none below zero, and no part named twice,
 * since a part is known by its name in the key. All zero is a whole with
 * nothing to split, drawn as the chart's empty state.
 */
function pie(data: Record<string, unknown>, donut: boolean): PieSpec | null {
  const read = runs(data)
  if (!read || read === 'crowded' || read.series.length !== 1) return null
  const [{ name, values }] = read.series
  if (values.some((v) => v < 0)) return null
  if (new Set(read.labels).size !== read.labels.length) return null
  if (data.donut !== undefined && typeof data.donut !== 'boolean') return null
  return { type: 'pie', ...read, series: [{ name, values }], donut: donut || data.donut === true }
}

/**
 * A point is where its two numbers put it: one without both would be drawn
 * somewhere it isn't. `points` alone is one series, named after the title.
 */
function scatter(data: Record<string, unknown>): ScatterSpec | 'crowded' | null {
  const { title, name } = data
  if (title !== undefined && typeof title !== 'string') return null
  if (name !== undefined && typeof name !== 'string') return null
  const x = scatterAxis(data.x)
  const y = scatterAxis(data.y)
  if (x === null || y === null) return null
  let series: ScatterSeriesSpec[]
  if (data.series !== undefined) {
    if (!Array.isArray(data.series)) return null
    series = []
    for (const s of data.series) {
      const points = isRecord(s) && typeof s.name === 'string' ? scatterPoints(s.points) : null
      if (!points) return null
      series.push({ name: s.name as string, points })
    }
  } else {
    const points = scatterPoints(data.points)
    if (!points) return null
    series = [{ name: name ?? title ?? 'Value', points }]
  }
  if (new Set(series.map((s) => s.name)).size !== series.length) return null
  if (series.length > MAX_SERIES) return 'crowded'
  return { type: 'scatter', title, series, ...(x && { x }), ...(y && { y }) }
}

function scatterPoints(v: unknown): ScatterPointSpec[] | null {
  if (!Array.isArray(v)) return null
  const points: ScatterPointSpec[] = []
  for (const p of v) {
    if (!isRecord(p) || !isNumber(p.x) || !isNumber(p.y)) return null
    if (p.label !== undefined && typeof p.label !== 'string') return null
    points.push(p.label === undefined ? { x: p.x, y: p.y } : { x: p.x, y: p.y, label: p.label })
  }
  return points
}

/**
 * What the two axes of a heatmap, bar chart, line or area are called: `x` and
 * `y`, each `{ "title": "…" }`, as a scatter plot's are. Either may be left
 * out; one that is there but not that is wrong, so the chart reads as source.
 */
function axisTitles(data: Record<string, unknown>): { x?: AxisSpec; y?: AxisSpec } | null {
  const axes: { x?: AxisSpec; y?: AxisSpec } = {}
  for (const key of ['x', 'y'] as const) {
    const v = data[key]
    if (v === undefined) continue
    if (!isRecord(v) || (v.title !== undefined && typeof v.title !== 'string')) return null
    if (v.title !== undefined) axes[key] = { title: v.title }
  }
  return axes
}

/** An axis may be left out (`undefined`); one that is there but wrong is `null`. */
function scatterAxis(v: unknown): ScatterAxisSpec | null | undefined {
  if (v === undefined) return undefined
  if (!isRecord(v)) return null
  const { title, unit } = v
  if (title !== undefined && typeof title !== 'string') return null
  if (unit !== undefined && typeof unit !== 'string') return null
  return { ...(title !== undefined && { title }), ...(unit !== undefined && { unit }) }
}

/**
 * What bars, lines, areas and pies share: labels and series, each a value per
 * label. `values` alone is one series, named after the title. No labels, or
 * no series, is a chart with nothing to draw: it reads as no labels.
 */
function runs(data: Record<string, unknown>, most = MAX_SERIES) {
  const { title, unit, name } = data
  if (title !== undefined && typeof title !== 'string') return null
  if (name !== undefined && typeof name !== 'string') return null
  if (unit !== undefined && typeof unit !== 'string') return null
  if (!isStrings(data.labels)) return null
  let labels: string[] = data.labels
  let series: LineSeriesSpec[]
  if (data.series !== undefined) {
    if (!Array.isArray(data.series)) return null
    series = []
    for (const s of data.series) {
      const read = entry(s)
      if (!read) return null
      series.push(read)
    }
  } else if (isNumbers(data.values)) {
    series = [{ name: name ?? title ?? 'Value', values: data.values }]
  } else return null
  if (series.some((s) => s.values.length !== labels.length)) return null
  // Names are how a reader tells series apart, in the key and the tooltip.
  if (new Set(series.map((s) => s.name)).size !== series.length) return null
  if (series.length > most) return 'crowded' as const
  if (!series.length) labels = []
  return { title, unit, labels, series }
}

/** The colours a line may ask for: anything else is drawn in the accent. */
const COLORS = new Set<LineColor>(['green', 'red'])

/** One series as the source writes it: a name and numbers, and a colour it may ask for. */
function entry(s: unknown): LineSeriesSpec | null {
  if (!isRecord(s) || typeof s.name !== 'string' || !isNumbers(s.values)) return null
  const color = COLORS.has(s.color as LineColor) ? (s.color as LineColor) : undefined
  return color ? { name: s.name, values: s.values, color } : { name: s.name, values: s.values }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function isStrings(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((s) => typeof s === 'string')
}

function isNumbers(v: unknown): v is number[] {
  return Array.isArray(v) && v.every(isNumber)
}

function isNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}
