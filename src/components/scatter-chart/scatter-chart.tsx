import { useRef, type ReactNode } from 'react'
import { chartTooltipClass, stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber, tickFormatter } from '../../lib/numbers'
import {
  AXIS_GAP,
  ChartEmpty,
  ChartKey,
  ChartLive,
  DEFAULT_SIZE,
  LabelProbe,
  labelled,
  seriesColor,
  Swatch,
  TipRow,
  useAxisGutter,
  useBox,
  useCompact,
  useLabelStep,
  XAxisTitle,
  Y_TITLE_ROOM,
  YAxisTitle,
  type SwatchShape,
} from '../chart-kit'
import type { ScatterAxis, ScatterChartProps, ScatterPoint, ScatterSeries } from './types'

/**
 * The most series one plot draws. Every pair of points can sit side by side,
 * so every pair of colours has to read apart, and past three they stop doing so.
 */
const MAX_SERIES = 3

/** Past this many points a ring about each dot would paint over the dots around it. */
const DENSE = 300

/** `formatNumber`, unless two decimals would round a tick away: then as the axis needs. */
function plain(ticks: readonly number[]): (value: number) => string {
  const exact = ticks.every((t) => Math.abs(Math.round(t * 100) / 100 - t) <= Math.abs(t) * 1e-9)
  return exact ? formatNumber : tickFormatter(ticks)
}

/** Each series' shape, so colour is never the only difference. */
const SHAPES: SwatchShape[] = ['circle', 'square', 'diamond']

type Placed = { point: ScatterPoint; series: ScatterSeries; k: number; left: number; top: number }

/** Where `v` falls along an axis, from 0 at its first tick to 1 at its last. */
function along(axis: ScatterAxis, v: number) {
  const lo = axis.ticks[0] ?? 0
  const hi = axis.ticks.at(-1) ?? lo + 1
  return hi > lo ? (v - lo) / (hi - lo) : 0.5
}

const pct = (share: number) => `${(share * 100).toFixed(2)}%`

/**
 * Two measures of the same things, one along each axis: one dot a thing.
 * Up to three series, each in its own series colour and shape, with a key
 * once there are two. Each dot is a target bigger than itself; its tooltip
 * names the point and gives both values.
 *
 * The plot takes focus: the arrow keys step through the points from left to
 * right, Home and End jump to the first and last, Esc puts the tooltip away.
 * With no points it shows `empty` in the plot's place. `height="fill"` takes
 * the parent's height, less the key and the axis labels.
 */
export function ScatterChart({
  className = '',
  label,
  series: all,
  x,
  y,
  height: given,
  describe,
  empty,
}: ScatterChartProps) {
  const series = all.slice(0, MAX_SERIES)
  const fill = given === 'fill'
  const fx = x.format ?? plain(x.ticks)
  const fy = y.format ?? plain(y.ticks)
  const rx = x.readout ?? fx
  const ry = y.readout ?? fy

  // Left to right, then bottom to top: the order the keys step in.
  const placed: Placed[] = series
    .flatMap((s, k) =>
      s.points
        // A point with no place on an axis is left out, not drawn in a corner.
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
        .map((point) => ({
          point,
          series: s,
          k,
          left: along(x, point.x),
          top: 1 - along(y, point.y),
        })),
    )
    .sort((a, b) => a.point.x - b.point.x || a.point.y - b.point.y)
  const n = placed.length

  const { cursor, shift, bounds, tip, hover, plot } = useChartTooltip(stepThrough(n), (i) => i < n)
  // Measured, so a narrow plot draws compact.
  const [plotBox, box] = useBox<HTMLDivElement>()
  const compact = useCompact(box.width)
  const height = given ?? DEFAULT_SIZE.scatter[compact ? 'compact' : 'full']
  const active = cursor?.at
  // The plot is inset for the labels around it: the y title, rotated, then the y labels, 40px or
  // more for a wide one. The end x labels are centred on the plot's edges, so each side is also
  // given half the widest x label, and the right 12px at least, so neither is cut off at the
  // chart's edge.
  const [yProbe, gutter] = useAxisGutter(40)
  const [xProbe, xBox] = useBox<HTMLSpanElement>()
  const overhang = Math.ceil(xBox.width / 2)
  const lead = y.title ? Y_TITLE_ROOM : 0
  const left = Math.max(gutter + lead, overhang)
  const right = Math.max(12, overhang)
  // With no key over it, the top y label has no room over the plot.
  const roofed = series.length > 1
  // The x labels, thinned to fit: the widest against the room between the two closest ticks.
  const foot = useRef<HTMLDivElement>(null)
  const closest = Math.min(...x.ticks.slice(1).map((t, k) => along(x, t) - along(x, x.ticks[k])))
  const xStep = useLabelStep(
    foot,
    xProbe,
    x.ticks.length,
    (el) =>
      closest > 0 && closest < Infinity ? el.getBoundingClientRect().width * closest : undefined,
    1,
  )
  if (!n) {
    return (
      <ChartEmpty className={className} label={label} height={height}>
        {empty}
      </ChartEmpty>
    )
  }

  const tooltip = ({ point, series: s, k }: Placed): ReactNode => {
    if (describe) return describe(point, s)
    return (
      <>
        <div className="flex items-center gap-1.5 font-bold text-ink-strong">
          <Swatch size="sm" shape={SHAPES[k]} color={seriesColor(k)} />
          {point.label ?? s.name}
        </div>
        {point.label && series.length > 1 && <div className="text-ink-soft">{s.name}</div>}
        <TipRow name={x.title ?? 'x'} value={rx(point.x)} />
        <TipRow name={y.title ?? 'y'} value={ry(point.y)} />
      </>
    )
  }

  return (
    <div
      ref={bounds}
      className={`relative flex flex-col gap-2 ${roofed ? '' : 'pt-2'} ${fill ? 'h-full' : ''} ${className}`}
      data-chart="scatter"
    >
      {series.length > 1 && (
        <ChartKey
          compact={compact}
          items={series.map((s, k) => ({ name: s.name, shape: SHAPES[k], color: seriesColor(k) }))}
        />
      )}
      {/* Every mark is placed in shares of the plot, so a filled plot needs no measuring. */}
      <div
        ref={plotBox}
        className={`relative ${fill ? 'min-h-24 flex-1' : ''}`}
        style={fill ? undefined : { height }}
      >
        {y.title && <YAxisTitle>{y.title}</YAxisTitle>}
        {y.ticks.map((t) => (
          <span
            key={t}
            aria-hidden="true"
            className="absolute -translate-y-1/2 text-right text-label whitespace-nowrap text-ink-soft tabular-nums"
            style={{ top: pct(1 - along(y, t)), left: lead, width: left - lead - AXIS_GAP }}
          >
            {fy(t)}
          </span>
        ))}
        <div
          className="absolute inset-y-0"
          style={{ left, right }}
          role="group"
          aria-roledescription="chart"
          aria-label={label}
          tabIndex={0}
          {...plot}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 block size-full overflow-visible"
          >
            {y.ticks.map((t) => (
              <path
                key={`y${t}`}
                d={`M0,${(100 - along(y, t) * 100).toFixed(2)} H100`}
                stroke="var(--line)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {x.ticks.map((t) => (
              <path
                key={`x${t}`}
                d={`M${(along(x, t) * 100).toFixed(2)},0 V100`}
                stroke="var(--line)"
                strokeWidth={1}
                strokeDasharray="2 3"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {placed.map((p, i) => (
            // A target bigger than the dot, so a pointer need not land on it dead centre.
            // Round, as the dot is: a square's corners would answer from 17px out.
            <span
              key={i}
              className={`absolute grid size-6 -translate-1/2 place-items-center rounded-full ${active === i ? 'z-20' : ''}`}
              style={{ left: pct(p.left), top: pct(p.top) }}
              data-point={p.point.label ?? `${p.series.name} ${i}`}
              {...hover(i)}
            >
              <Swatch
                shape={SHAPES[p.k]}
                color={seriesColor(p.k)}
                className={`transition-transform ${n > DENSE && active !== i ? 'opacity-60' : 'ring-2 ring-chart-surface'} ${active === i ? 'scale-150' : ''}`}
              />
              {active === i && (
                <span
                  ref={tip}
                  data-tooltip
                  className={`${chartTooltipClass} left-1/2 -translate-x-1/2 ${p.top < 0.35 ? 'top-full mt-1' : 'bottom-full mb-1'}`}
                  style={{ transform: `translateX(${shift}px)` }}
                >
                  {tooltip(p)}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      <div
        ref={foot}
        aria-hidden="true"
        className="relative h-4 text-label text-ink-soft tabular-nums"
        style={{ marginLeft: left, marginRight: right }}
      >
        {x.ticks.map(
          (t, k) =>
            labelled(k, x.ticks.length, xStep) && (
              <span
                key={t}
                className="absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: pct(along(x, t)) }}
              >
                {fx(t)}
              </span>
            ),
        )}
      </div>
      {x.title && (
        <XAxisTitle style={{ marginLeft: left, marginRight: right }}>{x.title}</XAxisTitle>
      )}
      <LabelProbe ref={yProbe} labels={y.ticks.map((t) => fy(t))} className="tabular-nums" />
      <LabelProbe ref={xProbe} labels={x.ticks.map((t) => fx(t))} className="tabular-nums" />
      <ChartLive>{cursor?.by === 'key' && tooltip(placed[cursor.at])}</ChartLive>
    </div>
  )
}
