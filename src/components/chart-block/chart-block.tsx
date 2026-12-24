import { useMemo } from 'react'
import { formatNumber, minMax, niceTicks, tickFormatter, withUnit } from '../../lib/numbers'
import { useUiSize } from '../../lib/uiSize'
import { withDefaults } from '../../lib/withDefaults'
import { BarList } from '../bar-list'
import { ChartKey, seriesColor, TipRow, TipTitle, type Dash } from '../chart-kit'
import { ColumnChart } from '../column-chart'
import { Heatmap } from '../heatmap'
import { LineChart } from '../line-chart'
import { PieChart } from '../pie-chart'
import { ScatterChart, type ScatterAxis } from '../scatter-chart'
import { SourceFigure } from '../source-figure'
import { describeChart, parseChart } from './spec'
import type {
  AreaSpec,
  ChartBlockProps,
  ChartSpec,
  ColumnSpec,
  LineColor,
  LineSeriesSpec,
  LineSpec,
  PieSpec,
  ScatterAxisSpec,
  ScatterSpec,
} from './types'

/** Where a title sits, spelled out so Tailwind finds each class. */
const TITLE_ALIGN = { start: 'text-start', center: 'text-center', end: 'text-end' } as const

/** A line's dash, by its place in the source: the library tells lines apart without a second hue. */
const DASHES: Dash[] = ['solid', 'dashed', 'dotted']

/** A line that means a status keeps its dash and takes the theme's colour for it. */
const LINE_COLORS: Record<LineColor, string> = {
  green: 'var(--color-success)',
  red: 'var(--color-danger)',
}

/** An axis's values: short where that stays exact, with a percent sign when that is the unit. */
const axis = (ticks: readonly number[], unit?: string) => {
  const write = tickFormatter(ticks)
  return (v: number) => (unit === '%' ? withUnit(write(v), unit) : write(v))
}

/**
 * A ```chart fence: one JSON object with a `type`, drawn by the library's own
 * charts — a heatmap, bars, lines, areas, a pie or a scatter plot — in the
 * same figure a Mermaid diagram sits in.
 *
 * While the fence is open it holds the figure's fixed-size placeholder: half
 * a JSON object can't be drawn. Once closed it draws, or — for source it
 * can't draw — shows the source with one plain sentence. Table swaps the
 * chart for its numbers.
 */
export function ChartBlock({
  className = '',
  code,
  streaming,
  label: customLabel,
  labels: overrides,
  download = true,
  titleAlign = 'center',
  ...downloading
}: ChartBlockProps) {
  const labels = withDefaults(
    {
      drawing: 'Drawing chart…',
      copy: 'Copy chart source',
      copied: 'Copied',
      download: 'Download chart as PNG',
      downloaded: 'Downloaded',
      downloadFailed: 'Couldn’t save the image',
      showChart: 'Show chart',
      showTable: 'Show chart as a table',
      showSource: 'Show chart source',
      chart: 'Chart',
      table: 'Table',
      source: 'Source',
      error: 'This chart has an error, so here is its source.',
      unsupported: (label: string) =>
        `This ${label.toLowerCase()} can’t be drawn here yet, so here is its source.`,
      crowded: 'This chart has more series than it can tell apart, so here is its source.',
      noData: 'No data',
      empty: 'No data to show',
      total: 'Total',
      other: 'Other',
      more: 'more',
    },
    overrides,
  )
  const compact = useUiSize() === 'compact'
  const parsed = useMemo(() => (streaming ? null : parseChart(code)), [code, streaming])
  const label = customLabel ?? describeChart(code)
  const figure = {
    label,
    source: code,
    labels: {
      drawing: labels.drawing,
      drawn: labels.chart,
      showDrawn: labels.showChart,
      source: labels.source,
      showSource: labels.showSource,
      copy: labels.copy,
      copied: labels.copied,
      download: labels.download,
      downloaded: labels.downloaded,
      downloadFailed: labels.downloadFailed,
    },
  }

  if (!parsed) return <SourceFigure className={className} {...figure} status="pending" />

  if (!parsed.ok) {
    const note =
      parsed.reason === 'unsupported'
        ? labels.unsupported(label)
        : parsed.reason === 'crowded'
          ? labels.crowded
          : labels.error
    return <SourceFigure className={className} {...figure} status="failed" note={note} />
  }

  const { spec } = parsed
  const name = spec.title ?? label
  return (
    <SourceFigure
      className={className}
      {...figure}
      status="drawn"
      download={download === false ? undefined : typeof download === 'string' ? download : name}
      {...downloading}
      views={[
        {
          id: 'table',
          label: labels.table,
          showLabel: labels.showTable,
          render: () => (
            <Table
              grid={grid(spec, labels.total)}
              caption={spec.title}
              compact={compact}
              noData={labels.noData}
              empty={labels.empty}
            />
          ),
        },
      ]}
    >
      {/* Closer to the frame in a compact UI or a figure narrower than 24rem, so the chart keeps the room. */}
      <div className={compact ? 'p-3' : 'p-4 @max-[24rem]:p-3'}>
        {/* 16px, not 12: a chart's top tick label stands 8px above its plot, so this leaves the
            title 8px clear of it. */}
        {spec.title && (
          <p className={`mb-4 text-sm font-semibold text-ink-strong ${TITLE_ALIGN[titleAlign]}`}>
            {spec.title}
          </p>
        )}
        {spec.type === 'heatmap' ? (
          <Heatmap
            label={name}
            rows={spec.rows}
            columns={spec.columns}
            values={spec.values}
            unit={spec.unit}
            domain={spec.domain}
            xTitle={spec.x?.title}
            yTitle={spec.y?.title}
            labels={{ noData: labels.noData }}
            empty={labels.empty}
          />
        ) : spec.type === 'column' ? (
          <Columns spec={spec} name={name} empty={labels.empty} />
        ) : spec.type === 'pie' ? (
          <Pie
            spec={spec}
            name={name}
            other={labels.other}
            total={labels.total}
            more={labels.more}
            empty={labels.empty}
          />
        ) : spec.type === 'scatter' ? (
          <Scatter spec={spec} name={name} empty={labels.empty} />
        ) : (
          <Lines spec={spec} name={name} total={labels.total} empty={labels.empty} />
        )}
      </div>
    </SourceFigure>
  )
}

/** What every drawn chart is told: its name, and what to say when it has nothing to draw. */
type Drawn<S> = { spec: S; name: string; empty: string }

/**
 * One series of bars in the accent; more stack, each in the next series
 * colour. A line rides over them on the same axis. On its side, one series is
 * a list of bars with each value written beside its bar.
 */
function Columns({ spec, name, empty }: Drawn<ColumnSpec>) {
  const { labels, series, unit } = spec
  if (spec.horizontal) {
    const values = series[0]?.values ?? []
    return (
      <BarList
        label={name}
        empty={empty}
        rows={labels.map((label, j) => ({ name: label, value: values[j] }))}
        // The value column is narrow: a word of unit belongs to the title and the table.
        format={(v) => (unit === '%' ? withUnit(formatNumber(v), unit) : formatNumber(v))}
      />
    )
  }
  const line = spec.line && {
    ...spec.line,
    color: spec.line.color && LINE_COLORS[spec.line.color],
  }
  const totals = labels.map((_, j) => series.reduce((sum, s) => sum + s.values[j], 0))
  const ticks = niceTicks(0, minMax([...totals, ...(line?.values ?? [])])[1])
  const shared = {
    label: name,
    labels,
    ticks,
    format: axis(ticks, unit),
    line,
    empty,
    xTitle: spec.x?.title,
    yTitle: spec.y?.title,
  }
  if (series.length !== 1) return <ColumnChart {...shared} series={series} />
  const [{ name: bars, values }] = series
  const value = (v: number) => withUnit(formatNumber(v), unit)
  return (
    <ColumnChart
      {...shared}
      values={values}
      name={bars}
      describe={(j) => (
        <>
          <TipTitle>{labels[j]}</TipTitle>
          {line ? (
            <>
              <TipRow name={bars} value={value(values[j])} swatch={{}} />
              <TipRow
                name={line.name}
                value={value(line.values[j])}
                swatch={{ shape: 'line', color: line.color ?? 'var(--color-ink-strong)' }}
              />
            </>
          ) : (
            <div className="text-ink-soft tabular-nums">{value(values[j])}</div>
          )}
        </>
      )}
    />
  )
}

/**
 * Each line in the accent (or the colour it asks for), told apart by its dash,
 * with a key once there are two. One area is a line shaded under; several
 * stack, each in the next series colour, as bars do.
 */
function Lines({ spec, name, total, empty }: Drawn<LineSpec | AreaSpec> & { total: string }) {
  const { labels, unit } = spec
  const stacked = spec.type === 'area' && spec.series.length > 1
  const series = spec.series.map((s, k) => {
    const color = (s as LineSeriesSpec).color
    return stacked
      ? { ...s, dash: undefined, color: seriesColor(k) }
      : { ...s, dash: DASHES[k], color: color && LINE_COLORS[color] }
  })
  const tops = stacked
    ? labels.map((_, j) => series.reduce((sum, s) => sum + s.values[j], 0))
    : series.flatMap((s) => s.values)
  const [least, most] = minMax(tops)
  const [lo, hi] = spec.type === 'line' && spec.domain ? spec.domain : [Math.min(0, least), most]
  const ticks = niceTicks(lo, hi)
  const compact = useUiSize() === 'compact'
  return (
    <div className="flex flex-col gap-3">
      {series.length > 1 && (
        <ChartKey
          compact={compact}
          items={series.map((s) =>
            stacked
              ? { name: s.name, color: s.color }
              : { name: s.name, shape: 'line', dash: s.dash, color: s.color },
          )}
        />
      )}
      <LineChart
        label={name}
        series={series}
        labels={labels}
        min={ticks[0]}
        max={ticks.at(-1)!}
        ticks={ticks}
        format={axis(ticks, unit)}
        readout={(v) => withUnit(formatNumber(v), unit)}
        area={spec.type === 'area' && !stacked}
        stacked={stacked}
        totalLabel={total}
        xTitle={spec.x?.title}
        yTitle={spec.y?.title}
        empty={empty}
      />
    </div>
  )
}

/** A whole and its parts: the pie folds the smallest past six into one. */
function Pie({
  spec,
  name,
  other,
  total,
  more,
  empty,
}: Drawn<PieSpec> & { other: string; total: string; more: string }) {
  const values = spec.series[0]?.values ?? []
  return (
    <PieChart
      label={name}
      slices={spec.labels.map((label, j) => ({ name: label, value: values[j] }))}
      donut={spec.donut}
      unit={spec.unit}
      labels={{ other, total, more }}
      empty={empty}
    />
  )
}

/** Each axis on tidy gridlines around the points it holds, in its own unit. */
function Scatter({ spec, name, empty }: Drawn<ScatterSpec>) {
  const along = (key: 'x' | 'y', given?: ScatterAxisSpec): ScatterAxis => {
    const values = spec.series.flatMap((s) => s.points.map((p) => p[key]))
    const ticks = niceTicks(...minMax(values))
    return {
      ticks,
      title: given?.title,
      format: axis(ticks, given?.unit),
      readout: (v) => withUnit(formatNumber(v), given?.unit),
    }
  }
  return (
    <ScatterChart
      label={name}
      series={spec.series}
      x={along('x', spec.x)}
      y={along('y', spec.y)}
      empty={empty}
    />
  )
}

/** A chart's numbers as rows and columns, with the unit in the corner. */
type Grid = {
  corner?: string
  columns: string[]
  rows: { label: string; values: (number | null)[] }[]
}

/**
 * A heatmap's rows stay its rows. Bars, lines, areas and pies turn on their
 * side: a row a label and a column a series, so a long run reads down a
 * narrow column rather than off the side of it. Stacks add their totals,
 * then the line over them, if any. A scatter plot is a row a point, its two
 * numbers across.
 */
function grid(spec: ChartSpec, total: string): Grid {
  if (spec.type === 'heatmap') {
    return {
      corner: spec.unit,
      columns: spec.columns,
      rows: spec.rows.map((label, r) => ({ label, values: spec.values[r] })),
    }
  }
  if (spec.type === 'scatter') {
    const many = spec.series.length > 1
    const title = (given: ScatterAxisSpec | undefined, fallback: string) =>
      given?.title ?? (given?.unit ? `${fallback} (${given.unit})` : fallback)
    return {
      columns: [title(spec.x, 'x'), title(spec.y, 'y')],
      rows: spec.series.flatMap((s) =>
        s.points.map((p) => ({
          label: p.label ? (many ? `${p.label} (${s.name})` : p.label) : s.name,
          values: [p.x, p.y],
        })),
      ),
    }
  }
  const stacked = (spec.type === 'column' || spec.type === 'area') && spec.series.length > 1
  const line = spec.type === 'column' ? spec.line : undefined
  return {
    corner: spec.unit,
    columns: [
      ...spec.series.map((s) => s.name),
      ...(stacked ? [total] : []),
      ...(line ? [line.name] : []),
    ],
    rows: spec.labels.map((label, j) => {
      const values = spec.series.map((s) => s.values[j])
      return {
        label,
        values: [
          ...values,
          ...(stacked ? [values.reduce((a, b) => a + b, 0)] : []),
          ...(line ? [line.values[j]] : []),
        ],
      }
    }),
  }
}

function Table({
  grid,
  caption,
  compact,
  noData,
  empty,
}: {
  grid: Grid
  caption?: string
  compact: boolean
  noData: string
  empty: string
}) {
  const cell = 'border-b border-line px-3 py-1.5 whitespace-nowrap'
  return (
    <div className="overflow-x-auto">
      <table className={`w-full border-collapse ${compact ? 'text-ui-sm' : 'text-sm'}`}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            <th className={`${cell} bg-tint/4 text-left font-normal text-ink-soft`}>
              {grid.corner}
            </th>
            {grid.columns.map((column, c) => (
              <th
                key={c}
                scope="col"
                className={`${cell} bg-tint/4 text-right font-semibold text-ink-strong`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!grid.rows.length && (
            <tr>
              <td
                colSpan={grid.columns.length + 1}
                className={`${cell} py-6 text-center text-ink-soft`}
              >
                {empty}
              </td>
            </tr>
          )}
          {grid.rows.map((row, r) => (
            <tr key={r}>
              <th scope="row" className={`${cell} text-left font-semibold text-ink-strong`}>
                {row.label}
              </th>
              {row.values.map((v, c) => (
                <td key={c} className={`${cell} text-right text-ink tabular-nums`}>
                  {v == null ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <span className="sr-only">{noData}</span>
                    </>
                  ) : (
                    formatNumber(v)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
