import type { ReactNode } from 'react'
import { chartTooltipClass, stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber } from '../../lib/numbers'
import {
  ChartEmpty,
  ChartKey,
  ChartLive,
  DEFAULT_SIZE,
  seriesColor,
  Swatch,
  TipRow,
  useBox,
  useCompact,
  type SwatchShape,
} from '../chart-kit'
import type { ScatterAxis, ScatterChartProps, ScatterPoint, ScatterSeries } from './types'

/**
 * The most series one plot draws. Every pair of points can sit side by side,
 * so every pair of colours has to read apart, and past three they stop doing so.
 */
const MAX_SERIES = 3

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
  const fx = x.format ?? formatNumber
  const fy = y.format ?? formatNumber
  const rx = x.readout ?? fx
  const ry = y.readout ?? fy

  // Left to right, then bottom to top: the order the keys step in.
  const placed: Placed[] = series
    .flatMap((s, k) =>
      s.points.map((point) => ({
        point,
        series: s,
        k,
        left: along(x, point.x),
        top: 1 - along(y, point.y),
      })),
    )
    .sort((a, b) => a.point.x - b.point.x || a.point.y - b.point.y)
  const n = placed.length

  const { cursor, shift, bounds, tip, hover, plot } = useChartTooltip(stepThrough(n))
  // Measured, so a narrow plot draws compact.
  const [plotBox, box] = useBox<HTMLDivElement>()
  const compact = useCompact(box.width)
  const height = given ?? DEFAULT_SIZE.scatter[compact ? 'compact' : 'full']
  const active = cursor?.at
  if (!n) {
    return (
      <ChartEmpty label={label} height={height}>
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
      className={`relative flex flex-col gap-2 ${fill ? 'h-full' : ''}`}
      data-chart="scatter"
    >
      {series.length > 1 && (
        <ChartKey
          compact={compact}
          items={series.map((s, k) => ({ name: s.name, shape: SHAPES[k], color: seriesColor(k) }))}
        />
      )}
      {/* The top tick's label stands half its height above the plot, so the title needs
          the extra room to keep clear of it. */}
      {y.title && <div className="mb-2 text-label text-ink-soft">{y.title}</div>}
      {/* Every mark is placed in shares of the plot, so a filled plot needs no measuring. */}
      <div
        ref={plotBox}
        className={`relative ${fill ? 'min-h-24 flex-1' : ''}`}
        style={fill ? undefined : { height }}
      >
        {y.ticks.map((t) => (
          <span
            key={t}
            aria-hidden="true"
            className="absolute left-0 w-[34px] -translate-y-1/2 text-right text-label text-ink-soft tabular-nums"
            style={{ top: pct(1 - along(y, t)) }}
          >
            {fy(t)}
          </span>
        ))}
        <div
          className="absolute inset-y-0 right-3 left-10"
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
                className={`ring-2 ring-chart-surface transition-transform ${active === i ? 'scale-150' : ''}`}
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
        aria-hidden="true"
        className="relative mr-3 ml-10 h-4 text-label text-ink-soft tabular-nums"
      >
        {x.ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: pct(along(x, t)) }}>
            {fx(t)}
          </span>
        ))}
      </div>
      {x.title && <div className="mt-1 ml-10 text-center text-label text-ink-soft">{x.title}</div>}
      <ChartLive>
        {cursor?.by === 'key' && placed[cursor.at] && tooltip(placed[cursor.at])}
      </ChartLive>
    </div>
  )
}
