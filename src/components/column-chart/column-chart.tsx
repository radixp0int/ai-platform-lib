import { useRef, type ReactNode } from 'react'
import { chartTooltipClass, stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber, niceTicks } from '../../lib/numbers'
import {
  CHART_SURFACE,
  ChartEmpty,
  AXIS_GAP,
  ChartKey,
  ChartLive,
  DASH,
  DEFAULT_SIZE,
  drawnHeight,
  flushPitch,
  LabelProbe,
  labelled,
  seriesColor,
  TipRow,
  useAxisGutter,
  useBox,
  useCompact,
  useLabelStep,
  XAxisTitle,
  Y_TITLE_ROOM,
  YAxisTitle,
  type ChartKeyItem,
} from '../chart-kit'
import { brokenPath } from '../chart-kit/path'
import type { LineSeries } from '../line-chart'
import type { ColumnChartProps, ColumnSeries } from './types'

/** A stacked series with its colour settled: its own, or the next series colour. */
type Painted = ColumnSeries & { color: string }

/** A line over the columns is drawn in the strongest ink, so it reads over the accent. */
const LINE = 'var(--color-ink-strong)'

/**
 * The least a column can be to hover, in px: a column of nothing, or a
 * sliver, keeps a target at its foot of the size a fingertip needs (WCAG 2.5.8).
 */
const MIN_TARGET = 24

/** A value as a tooltip writes it: one not given is nothing, one that is not a number, a dash. */
const written = (v = 0) => (Number.isFinite(v) ? formatNumber(v) : '–')

/** A value as it can be drawn: one that is missing or not a number counts as nothing. */
const amount = (v: number | undefined) => (Number.isFinite(v) ? Math.max(0, v!) : 0)

/**
 * One bar a day (or an hour), accent, rounded at the top. `part` draws a share
 * of each bar solid and the rest faint, for one type out of the total. `series`
 * stacks each bar into its types instead. `line` draws a line over the columns
 * on the same axis, a point over the middle of each.
 *
 * The plot takes focus: ← → step through the columns, Home and End jump to the
 * ends, Esc puts the tooltip away. The tooltip stays inside the chart, however
 * near the edge its column is. With no columns it shows `empty` in their place.
 *
 * A column answers the pointer only where it is drawn, and its tooltip hangs
 * off its top: the empty room above a short column, and the gap between two,
 * show nothing. A column too short to hit keeps a 24px target at its foot.
 *
 * `height="fill"` takes the parent's height: the plot grows into whatever the
 * key and the labels leave, and the columns are drawn to it.
 */
export function ColumnChart(props: ColumnChartProps) {
  const { label, labels, format = String, line } = props
  const series: Painted[] | undefined = props.series?.map((s, k) => ({
    ...s,
    color: s.color ?? seriesColor(k),
  }))
  const n = labels.length
  const lineColor = line?.color ?? LINE
  const fill = props.height === 'fill'
  const totals = series
    ? labels.map((_, j) => series.reduce((sum, s) => sum + amount(s.values[j]), 0))
    : labels.map((_, j) => amount(props.values?.[j]))
  const top = [...totals, ...(line?.values ?? [])].reduce((a, b) => Math.max(a, amount(b)), 0)
  // Fractions all under one get an axis of their own size; counts, an even top of two or more.
  const peak = props.ticks?.length
    ? Math.max(...props.ticks)
    : top > 0 && top < 1
      ? niceTicks(0, top, 2).at(-1)!
      : Math.max(2, Math.ceil(Math.max(1, top) / 2) * 2)
  const ticks = props.ticks ?? [0, peak / 2, peak]

  // ← → step through the columns, Home and End jump to the ends.
  const {
    cursor: active,
    shift,
    bounds: root,
    tip,
    hover,
    plot,
  } = useChartTooltip(stepThrough(n, { vertical: false }), (j) => j < n)

  // The plot is measured: the line's points sit over the middle of each
  // column, a filled plot is as tall as it was laid out, and a narrow one
  // draws compact.
  const [area, box] = useBox<HTMLDivElement>(n > 0)
  const width = box.width
  // The plot sits right of the axis labels: 30px, or more for a wide label such as `$25,000`.
  const [axisProbe, gutter] = useAxisGutter(30)
  // A y title stands left of them, up the side.
  const lead = props.yTitle ? Y_TITLE_ROOM : 0
  // The chart is all of it.
  const compact = useCompact(width + gutter + lead)
  const usual = DEFAULT_SIZE.column[compact ? 'compact' : 'full']
  const height = props.height ?? usual
  const h = drawnHeight(height, box.height, usual)
  const usualGap = compact ? (n > 20 ? 2 : n > 10 ? 4 : 8) : n > 20 ? 3 : n > 10 ? 6 : 12
  // Closer for a long run: the gaps take at most a third of the plot, so every column fits.
  const gapIn = (w: number) => (w > 0 ? Math.min(usualGap, w / (3 * n)) : usualGap)
  const gap = gapIn(width)

  // The labels under the columns, thinned to fit: the widest against a column and its gap.
  const probe = useRef<HTMLSpanElement>(null)
  const step = useLabelStep(
    area,
    probe,
    n,
    // A column and its gap; the last label is set flush with its column's edge.
    (el) => {
      const across = el.getBoundingClientRect().width
      return flushPitch(
        (across + gapIn(across)) / n,
        (across - gapIn(across) * (n - 1)) / n,
        probe.current?.getBoundingClientRect().width ?? 0,
      )
    },
    n <= 7 ? 1 : Math.ceil(n / 5),
  )
  const slot = (width - gap * (n - 1)) / n
  const cx = (j: number) => j * (slot + gap) + slot / 2
  const cy = (v: number) => h - (amount(v) / peak) * h
  // The line's marked column: the one with the tooltip, or a lone column, as its line has no segment.
  const dot = active?.at ?? (n === 1 ? 0 : null)
  const linePath = line && brokenPath(line.values, (j, v) => `${cx(j)},${cy(v)}`)

  const tooltip = (j: number): ReactNode =>
    props.describe ? (
      props.describe(j)
    ) : series ? (
      <StackedTip
        label={labels[j]}
        total={totals[j]}
        series={series}
        index={j}
        line={line && { ...line, color: lineColor }}
      />
    ) : null

  if (!n) {
    return (
      <ChartEmpty className={props.className} label={label} height={height}>
        {props.empty}
      </ChartEmpty>
    )
  }

  // The top gridline's label stands half its height above the plot: with no key over it,
  // the chart keeps that room itself, so the label is never cut off by the frame.
  const keyed = Boolean(series || line) && props.legend !== false
  const key: ChartKeyItem[] = [
    ...(series ?? (props.name ? [{ name: props.name }] : [])).map((s) => ({
      name: s.name,
      color: 'color' in s ? s.color : undefined,
    })),
    ...(line
      ? [{ name: line.name, shape: 'line' as const, dash: line.dash, color: lineColor }]
      : []),
  ]
  return (
    <div
      ref={root}
      className={`flex flex-col ${series || line ? 'gap-3' : 'gap-2'} ${keyed ? '' : 'pt-2'} ${fill ? 'h-full' : ''} ${props.className ?? ''}`}
      data-chart="columns"
    >
      {keyed && <ChartKey items={key} compact={compact} />}
      <div
        ref={area}
        className={`relative rounded-control ${fill ? 'min-h-24 flex-1' : ''}`}
        style={{ marginLeft: gutter + lead, ...(fill ? undefined : { height }) }}
        role="group"
        aria-roledescription="chart"
        aria-label={label}
        tabIndex={0}
        {...plot}
      >
        {props.yTitle && <YAxisTitle style={{ left: -(gutter + lead) }}>{props.yTitle}</YAxisTitle>}
        {ticks.map((t) => (
          <span key={t} aria-hidden="true">
            <span className="absolute inset-x-0 h-px bg-line" style={{ bottom: (t / peak) * h }} />
            <span
              className="absolute translate-y-1/2 text-right text-label whitespace-nowrap text-ink-soft tabular-nums"
              style={{ bottom: (t / peak) * h, left: -gutter, width: gutter - AXIS_GAP }}
            >
              {format(t)}
            </span>
          </span>
        ))}
        <div className="absolute inset-0 flex items-end" style={{ gap }}>
          {totals.map((total, j) => {
            const whole = (total / peak) * h
            const solid = props.part ? (amount(props.part[j]) / peak) * h : whole
            // A value too small to see still leaves a hairline, and the gaps between
            // a column's pieces go once they would use up its height.
            const drawn = whole > 0 ? Math.max(1, whole) : 0
            const pieces = series ? series.filter((s) => amount(s.values[j]) > 0).length : 2
            const keyed = active?.by === 'key' && active.at === j
            // The point of the line over this column, as a height from the foot.
            const point = line ? (amount(line.values[j]) / peak) * h : 0
            return (
              // The slot is only the room a column has; the tint marks it for the keys.
              <div
                key={j}
                className={`relative flex h-full min-w-0 flex-1 items-end justify-center rounded-control ${keyed ? 'bg-tint/8' : ''}`}
              >
                {/* What a pointer can hit is the column as drawn, from its foot up to its top, or up to the
                    line's point if that is higher; the room above it hears nothing. */}
                <div
                  className="relative flex w-[72%] max-w-[60px] min-w-px items-end"
                  style={{ height: Math.max(whole, point, MIN_TARGET) }}
                  data-column={labels[j]}
                  {...hover(j)}
                >
                  <div
                    className={`flex w-full flex-col-reverse ${drawn >= pieces * 4 ? 'gap-[2px]' : ''}`}
                    style={{ height: drawn }}
                  >
                    {series ? (
                      <Stack series={series} index={j} />
                    ) : (
                      <>
                        {solid > 0 && (
                          <span
                            className={`block shrink-0 bg-accent ${solid >= whole ? 'rounded-t-check' : ''}`}
                            style={{ height: solid }}
                          />
                        )}
                        {whole - solid > 0.5 && (
                          <span className="block min-h-0 flex-1 rounded-t-check bg-accent/20" />
                        )}
                      </>
                    )}
                  </div>
                  {active?.at === j && (
                    <div
                      ref={tip}
                      data-tooltip
                      aria-hidden="true"
                      // Hangs off the column, so it sits over its top and not over the plot's;
                      // clear of the line's point, which stands a little proud of its height.
                      className={`${chartTooltipClass} bottom-full left-1/2 -translate-x-1/2 transition-none ${line ? 'mb-2.5' : 'mb-1'}`}
                      style={{ transform: `translateX(${shift}px)` }}
                    >
                      {tooltip(j)}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {line && linePath && width > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-visible"
            width={width}
            height={h}
          >
            {/* A ring of the surface, so the line stays apart from the columns it crosses. */}
            <path
              d={linePath}
              fill="none"
              stroke={CHART_SURFACE}
              strokeWidth={6}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <path
              d={linePath}
              fill="none"
              stroke={lineColor}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={DASH[line.dash ?? 'solid']}
              data-series={line.name}
            />
            {dot != null && Number.isFinite(line.values[dot] ?? 0) && (
              <circle
                cx={cx(dot)}
                cy={cy(line.values[dot] ?? 0)}
                r={4.5}
                fill={lineColor}
                stroke={CHART_SURFACE}
                strokeWidth={2}
              />
            )}
          </svg>
        )}
      </div>
      <ChartLive>{active?.by === 'key' && tooltip(active.at)}</ChartLive>
      <div aria-hidden="true" className="relative flex" style={{ gap, marginLeft: gutter + lead }}>
        {labels.map((l, j) => (
          // Centred under its column; one wider than its column runs inward from
          // either end rather than past the chart's edge, and one wider than the plot is cut.
          <span
            key={j}
            className={`flex min-w-0 flex-1 text-label whitespace-nowrap text-ink-soft ${n > 1 && j === 0 ? 'justify-start' : n > 1 && j === n - 1 ? 'justify-end' : 'justify-center'}`}
          >
            {labelled(j, n, step) && (
              <span
                className="min-w-full shrink-0 truncate text-center"
                style={{ maxWidth: width || undefined }}
                title={l}
              >
                {l}
              </span>
            )}
          </span>
        ))}
        <LabelProbe ref={probe} labels={labels} />
        <LabelProbe ref={axisProbe} labels={ticks.map((t) => format(t))} className="tabular-nums" />
      </div>
      {props.xTitle && (
        <XAxisTitle style={{ marginLeft: gutter + lead }}>{props.xTitle}</XAxisTitle>
      )}
    </div>
  )
}

/**
 * One column's types, the first at the foot. Each takes its share of the
 * column's height, so the top lands on the gridline its total names.
 */
function Stack({ series, index }: { series: readonly Painted[]; index: number }) {
  const shares = series.map((s) => amount(s.values[index]))
  const top = shares.findLastIndex((v) => v > 0)
  return shares.map((v, k) =>
    v > 0 ? (
      <span
        key={series[k].name}
        data-segment={series[k].name}
        className={`block min-h-0 ${k === top ? 'rounded-t-check' : ''}`}
        style={{ flex: `${v} 1 0%`, background: series[k].color }}
      />
    ) : null,
  )
}

/** The default tooltip of a stacked column: its label and total, then each type, then the line. */
function StackedTip({
  label,
  total,
  series,
  index,
  line,
}: {
  label: string
  total: number
  series: readonly Painted[]
  index: number
  line?: LineSeries
}) {
  return (
    <>
      {/* With no type a number there is no total, not one of zero. */}
      <TipRow
        strong
        name={label}
        value={series.every((s) => written(s.values[index]) === '–') ? '–' : formatNumber(total)}
      />
      {[...series].reverse().map((s) => (
        <TipRow
          key={s.name}
          name={s.name}
          value={written(s.values[index])}
          swatch={{ color: s.color }}
        />
      ))}
      {line && (
        <TipRow
          name={line.name}
          value={written(line.values[index])}
          swatch={{ shape: 'line', dash: line.dash, color: line.color }}
        />
      )}
    </>
  )
}
