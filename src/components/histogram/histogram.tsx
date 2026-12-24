import { useMemo, type PointerEvent } from 'react'
import { chartTooltipClass, stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber, niceTicks } from '../../lib/numbers'
import {
  AXIS_GAP,
  ChartEmpty,
  ChartKey,
  ChartLive,
  DASH,
  DEFAULT_SIZE,
  drawnHeight,
  LabelProbe,
  TipRow,
  TipTitle,
  useAxisGutter,
  useBox,
  useCompact,
  XAxisTitle,
  Y_TITLE_ROOM,
  YAxisTitle,
} from '../chart-kit'
import { axisLabels, columnPath, columnsPath, markNames } from './layout'
import { useTextWidths } from './use-text-widths'
import type { HistogramLabels, HistogramProps } from './types'

const LABELS: HistogramLabels = {
  count: 'Count',
  share: 'Share',
  range: (from, to) => `${from} to ${to}`,
  orMore: (from) => `${from} or more`,
}

/** The least a bin's target is high, in px, so an empty or tiny bin can still be hovered. */
const MIN_TARGET = 24

/** The room one mark's name takes above the columns, in px: a line of 11px type. */
const MARK_ROW = 15

/** A mark given no dash takes the next of these, so two still differ in the key. */
const MARK_DASHES = ['solid', 'dashed', 'dotted'] as const

/** More marks than this are named in a key, not beside their rules. */
const NAMED_MARKS = 3

/** The decimals `v` is written with: `0.125` has three. A third, which has no end, none. */
function decimals(v: number): number {
  for (let d = 0; d <= 8; d++)
    if (Math.abs(Number(v.toFixed(d)) - v) <= Math.abs(v) * 1e-9) return d
  return 0
}

/** Enough decimals to write every bin's edge as it is, and two at least. */
function edges(binWidth: number, start: number): (value: number) => string {
  // A width with no end to its decimals is told apart by its size instead.
  const size = binWidth > 0 ? Math.min(8, 1 - Math.floor(Math.log10(binWidth))) : 0
  const digits = Math.max(2, decimals(binWidth) || size, decimals(start))
  const writer = new Intl.NumberFormat(undefined, { maximumFractionDigits: digits })
  return (value) => writer.format(value)
}

/** Clears the float noise of adding bin widths: 0.1 × 3 is 0.3. */
const clean = (v: number) => Number(v.toPrecision(12))

/**
 * How a set of values is spread: a column a bin, a hairline apart while there
 * is room for one, with the x axis labelled on round values and `marks` ruled
 * across, such as the median and the 95th percentile. It takes counts, not raw
 * values, so it draws a million as fast as a hundred.
 *
 * Labels that would run together are thinned. Mark names sit beside their
 * rules, or move to a key above the plot where they would not fit.
 *
 * The plot takes focus: ← → step through the bins, Home and End jump to the
 * ends, Esc puts the tooltip away. A bin's tooltip gives its range, its count
 * and its share of the whole.
 */
export function Histogram(props: HistogramProps) {
  const {
    label,
    counts,
    binWidth,
    start = 0,
    openEnded = false,
    marks = [],
    format = edges(props.binWidth, props.start ?? 0),
    formatCount = formatNumber,
    xTitle,
    yTitle,
  } = props
  const words = { ...LABELS, ...props.labels }
  const n = counts.length
  const fill = props.height === 'fill'
  const heights = counts.map((c) => (Number.isFinite(c) && c > 0 ? c : 0))
  const total = heights.reduce((sum, c) => sum + c, 0)
  // At least four high, so a handful of counts doesn't get gridlines between whole numbers.
  const ticks = niceTicks(
    0,
    heights.reduce((max, c) => Math.max(max, c), 4),
  )
  const peak = ticks[ticks.length - 1]
  const span = n * binWidth
  const end = clean(start + span)
  const at = (v: number) => ((v - start) / span) * 100

  const {
    cursor: active,
    shift,
    bounds,
    tip,
    hover,
    plot,
  } = useChartTooltip(stepThrough(n, { vertical: false }), (j) => j < n)
  const [area, box] = useBox<HTMLDivElement>(n > 0)
  const [axisProbe, gutter] = useAxisGutter(30)
  const lead = yTitle ? Y_TITLE_ROOM : 0
  const compact = useCompact(box.width + gutter + lead)
  const usual = DEFAULT_SIZE.column[compact ? 'compact' : 'full']
  const height = props.height ?? usual
  const drawn = drawnHeight(height, box.height, usual)

  // Round values along the foot. An open end is named where the last bin begins,
  // and a round value too near it to fit is left out.
  const open = openEnded ? clean(end - binWidth) : null
  const round = span > 0 ? niceTicks(start, end, compact ? 4 : 8) : []
  const step = round.length > 1 ? round[1] - round[0] : 0
  const values = round.filter((v) => v >= start && v <= (open == null ? end : open - step * 0.6))
  const written = (v: number) => (v === open ? `${format(v)}+` : format(v))
  const foot = open == null ? values : [...values, open]
  const [footWidth, footProbe] = useTextWidths(foot.map(written), 'text-label tabular-nums')

  // The marks on the axis, and their names with their values.
  const shown = marks
    .filter((m) => at(m.value) >= 0 && at(m.value) <= 100)
    .map((m, i) => ({ ...m, dash: m.dash ?? MARK_DASHES[i % MARK_DASHES.length] }))
  const names = shown.map((m) => `${m.name} ${format(m.value)}`)
  const [nameWidth, nameProbe] = useTextWidths(names, 'text-label font-bold')

  // Until it is measured the plot is taken to be this wide.
  const width = box.width || 600
  const px = (v: number) => (at(v) / 100) * width
  const spots = axisLabels(values, open, px, (v) => footWidth(foot.indexOf(v)), width)
  // Beside their rules when they fit there and leave the columns most of the height.
  const beside =
    shown.length <= NAMED_MARKS && shown.length * MARK_ROW <= drawn / 3
      ? markNames(
          shown.map((m) => px(m.value)),
          shown.map((_, i) => nameWidth(i)),
          width,
        )
      : null
  const head = beside ? shown.length * MARK_ROW : 0
  const h = Math.max(1, drawn - head)

  const tall = (count: number) => (count > 0 ? Math.max(1, (count / peak) * h) : 0)
  // Worked out once for a size, not again for every move of the pointer.
  const columns = useMemo(
    () => columnsPath(heights.map(tall), width, h),
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    [counts, width, h, peak],
  )
  const on = active && active.at < n ? active.at : null

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width) return
    const j = Math.floor(((e.clientX - rect.left) / rect.width) * n)
    const bin = Math.max(0, Math.min(n - 1, j))
    // Like a column, a bin answers where it is drawn, with room for a fingertip.
    if (rect.bottom - e.clientY <= Math.max(tall(heights[bin]), MIN_TARGET)) {
      hover(bin).onPointerEnter(e)
    } else hover(bin).onPointerLeave(e)
  }

  const heading = (j: number) => {
    const from = format(clean(start + j * binWidth))
    return openEnded && j === n - 1
      ? words.orMore(from)
      : words.range(from, format(clean(start + (j + 1) * binWidth)))
  }
  const tooltip = (j: number) => (
    <>
      <TipTitle>{heading(j)}</TipTitle>
      <TipRow name={words.count} value={formatCount(heights[j])} />
      <TipRow name={words.share} value={`${formatNumber((heights[j] / total) * 100)}%`} />
    </>
  )

  if (!total || !(binWidth > 0)) {
    return (
      <ChartEmpty className={props.className} label={label} height={height}>
        {props.empty}
      </ChartEmpty>
    )
  }

  return (
    <div
      ref={bounds}
      className={`flex flex-col gap-1.5 pt-2 ${fill ? 'h-full' : ''} ${props.className ?? ''}`}
      data-chart="histogram"
    >
      {!beside && shown.length > 0 && (
        <ChartKey
          compact={compact}
          items={shown.map((m, i) => ({
            name: names[i],
            shape: 'line' as const,
            dash: m.dash,
            color: 'var(--ink-strong)',
          }))}
        />
      )}
      <div
        ref={area}
        className={`relative touch-pan-y rounded-control ${fill ? 'min-h-24 flex-1' : ''}`}
        style={{ marginLeft: gutter + lead, ...(fill ? undefined : { height }) }}
        role="group"
        aria-roledescription="chart"
        aria-label={label}
        tabIndex={0}
        {...plot}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onPointerLeave={hover(0).onPointerLeave}
      >
        {yTitle && <YAxisTitle style={{ left: -(gutter + lead) }}>{yTitle}</YAxisTitle>}
        {ticks.map((t) => (
          <span key={t} aria-hidden="true">
            <span className="absolute inset-x-0 h-px bg-line" style={{ bottom: (t / peak) * h }} />
            <span
              className="absolute translate-y-1/2 text-right text-label whitespace-nowrap text-ink-soft tabular-nums"
              style={{ bottom: (t / peak) * h, left: -gutter, width: gutter - AXIS_GAP }}
            >
              {formatCount(t)}
            </span>
          </span>
        ))}
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${h}`}
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 block w-full overflow-hidden"
          style={{ height: h }}
        >
          <path d={columns} className={`fill-accent ${on == null ? '' : 'opacity-55'}`} data-bars />
          {on != null && (
            <path
              d={columnPath(
                (on * width) / n + (width / n >= 4 ? 1 : 0),
                width / n >= 4 ? width / n - 2 : Math.max(1, width / n),
                tall(heights[on]),
                h,
              )}
              className="fill-accent"
              data-bar={on}
            />
          )}
        </svg>
        {on != null && (
          <div
            className="pointer-events-none absolute bottom-0"
            style={{
              left: `${(on / n) * 100}%`,
              width: `${100 / n}%`,
              height: Math.max(tall(heights[on]), MIN_TARGET),
            }}
          >
            <div
              ref={tip}
              data-tooltip
              aria-hidden="true"
              className={`${chartTooltipClass} bottom-full left-1/2 mb-1 -translate-x-1/2 transition-none`}
              style={{ transform: `translateX(${shift}px)` }}
            >
              {tooltip(on)}
            </div>
          </div>
        )}
        {shown.map((m, i) => (
          <span
            key={i}
            data-mark={m.name}
            className="pointer-events-none absolute bottom-0 w-0"
            style={{ left: `${at(m.value)}%`, top: beside ? i * MARK_ROW : 0 }}
          >
            <svg aria-hidden="true" className="absolute inset-y-0 -left-px h-full w-0.5">
              <path
                d={`M1,0 V${drawn}`}
                stroke="var(--ink-strong)"
                strokeWidth={1.25}
                strokeDasharray={DASH[m.dash]}
              />
            </svg>
            {beside && (
              <span
                className="absolute top-0 text-label font-bold whitespace-nowrap text-ink-strong"
                style={{ left: beside[i] - px(m.value) }}
              >
                {names[i]}
              </span>
            )}
          </span>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="relative h-4 shrink-0 text-label text-ink-soft tabular-nums"
        style={{ marginLeft: gutter + lead }}
      >
        {spots.map((spot) => (
          <span
            key={spot.value}
            className="absolute top-0 max-w-full truncate"
            style={{ left: `${(spot.left / width) * 100}%` }}
          >
            {written(spot.value)}
          </span>
        ))}
        {footProbe}
        {nameProbe}
        <LabelProbe
          ref={axisProbe}
          labels={ticks.map((t) => formatCount(t))}
          className="tabular-nums"
        />
      </div>
      {xTitle && <XAxisTitle style={{ marginLeft: gutter + lead }}>{xTitle}</XAxisTitle>}
      {/* The marks for a screen reader, then the bin the keys are on. */}
      {marks.length > 0 && (
        <span className="sr-only">
          {marks.map((m) => `${m.name} ${format(m.value)}`).join(', ')}
        </span>
      )}
      <ChartLive>{active?.by === 'key' && tooltip(active.at)}</ChartLive>
    </div>
  )
}
