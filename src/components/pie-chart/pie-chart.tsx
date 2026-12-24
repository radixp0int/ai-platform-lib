import type { ReactNode } from 'react'
import { chartTooltipClass, stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber, formatShort, withUnit } from '../../lib/numbers'
import { withDefaults } from '../../lib/withDefaults'
import {
  ChartEmpty,
  ChartLive,
  DEFAULT_SIZE,
  GapMask,
  Swatch,
  useBox,
  useCompact,
  useGapId,
} from '../chart-kit'
import { pieSlices } from './slices'
import type { PieChartProps } from './types'

/** A donut's hole, as a share of its radius. */
const HOLE = 0.6
/** The viewBox reaches a little past the unit circle, so the gaps run clean off the rim. */
const PAD = 0.04

/** How many of the parts folded into "Other" its tooltip names; the rest are counted. */
const NAMED = 5

/** The steps a donut's total is tried in, largest first, each with its size in px. */
const TOTAL_TYPE = [
  ['text-lg', 18],
  ['text-sm', 14],
  ['text-label', 11],
] as const
/** About how wide a bold figure is, as a share of its type size. */
const FIGURE = 0.6

/** `12%`, or `<1%` and `>99%` for a part that would round to nothing or to the whole. */
function share(part: number, whole: number): string {
  const p = whole > 0 ? part / whole : 0
  if (p > 0 && p < 0.005) return '<1%'
  return p < 1 && p >= 0.995 ? '>99%' : `${Math.round(p * 100)}%`
}

const point = (r: number, a: number) =>
  `${(r * Math.cos(a)).toFixed(4)},${(r * Math.sin(a)).toFixed(4)}`

/**
 * An arc from `a0` to `a1` at radius `r`, as path commands. Split in two
 * halves so a slice of the whole circle still draws: an arc whose ends meet
 * draws nothing.
 */
function arc(r: number, a0: number, a1: number, sweep: 0 | 1): string {
  const mid = (a0 + a1) / 2
  return `A${r},${r} 0 0 ${sweep} ${point(r, mid)} A${r},${r} 0 0 ${sweep} ${point(r, a1)}`
}

function slicePath(a0: number, a1: number, donut: boolean): string {
  if (!donut) return `M0,0 L${point(1, a0)} ${arc(1, a0, a1, 1)} Z`
  return `M${point(1, a0)} ${arc(1, a0, a1, 1)} L${point(HOLE, a1)} ${arc(HOLE, a1, a0, 0)} Z`
}

/**
 * One whole split into its parts: a pie, or a donut with the total in the
 * middle. Largest slice first, clockwise from the top, each in the next series
 * colour with a hairline gap between them; past six, the smallest
 * fold into a grey "Other". The key beside it gives each part's amount and
 * share, so no colour has to be matched to read a number. With nothing to
 * split it shows `empty` in its place.
 *
 * The pie takes focus: the arrow keys step through the slices, Home and End
 * jump to the first and last, Esc puts the tooltip away.
 *
 * `size="fill"` draws the biggest pie its parent's box holds beside the key,
 * or above it once the box is narrower than 28rem.
 */
export function PieChart(props: PieChartProps) {
  const { label, donut = false, unit } = props
  const fill = props.size === 'fill'
  const format = props.format ?? formatNumber
  const labels = withDefaults({ other: 'Other', total: 'Total', more: 'more' }, props.labels)
  const slices = pieSlices(props.slices, labels.other)
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const n = slices.length

  const { cursor, shift, bounds, tip, hover, plot } = useChartTooltip(stepThrough(n), (k) => k < n)
  const gaps = useGapId()
  // Filling, the pie is as wide as the box beside the key is wide or tall, whichever is less.
  const [slot, box] = useBox<HTMLDivElement>(fill)
  // Measured, so a pie in a narrow box draws compact.
  const [, whole] = useBox(true, bounds)
  const compact = useCompact(whole.width)
  const usual = DEFAULT_SIZE.pie[compact ? 'compact' : 'full']
  const size =
    props.size === 'fill'
      ? Math.floor(Math.min(box.width, box.height)) || usual
      : (props.size ?? usual)
  const active = cursor?.at
  if (!n) {
    return (
      <ChartEmpty className={props.className} label={label} height={fill ? 'fill' : size}>
        {props.empty}
      </ChartEmpty>
    )
  }

  // Clockwise from the top: each slice's start and end angle.
  let a = -Math.PI / 2
  const angles = slices.map((s) => {
    const a0 = a
    a += (s.value / total) * Math.PI * 2
    return [a0, a] as const
  })

  const tooltip = (k: number): ReactNode => {
    const s = slices[k]
    return (
      <>
        <div className="flex items-center gap-1.5 font-bold text-ink-strong">
          <Swatch size="sm" color={s.color} />
          {s.name}
        </div>
        <div className="text-ink-soft tabular-nums">
          {withUnit(format(s.value), unit)} · {share(s.value, total)}
        </div>
        {s.folded && (
          <div className="text-ink-soft">
            {s.folded
              .slice(0, NAMED)
              .map((f) => f.name)
              .join(', ')}
            {s.folded.length > NAMED &&
              `, +${formatNumber(s.folded.length - NAMED)} ${labels.more}`}
          </div>
        )}
      </>
    )
  }

  // Where the tooltip hangs: the middle of the slice in focus, as a share of the box.
  const anchor = (k: number) => {
    const [a0, a1] = angles[k]
    const r = donut ? (1 + HOLE) / 2 : 0.62
    const m = (a0 + a1) / 2
    const at = (v: number) => `${(((v + 1 + PAD) / (2 + 2 * PAD)) * 100).toFixed(2)}%`
    return { left: at(r * Math.cos(m)), top: at(r * Math.sin(m)) }
  }

  // The total is written in the largest type the hole holds, and cut short when none does.
  // One the host writes can't be cut short, so it goes to the foot of the key instead.
  const room = (size * HOLE) / (1 + PAD) - 8
  const fits = (text: string, px: number) => text.length * px * FIGURE <= room
  let middle = format(total)
  let type = TOTAL_TYPE.find(([, px]) => fits(middle, px))
  if (!type && !props.format) {
    middle = formatShort(total)
    type = TOTAL_TYPE.find(([, px]) => fits(middle, px))
  }

  const pie = (
    <div
      className="relative shrink-0 rounded-full"
      style={{ width: size, height: size }}
      role="group"
      aria-roledescription="chart"
      aria-label={label}
      tabIndex={0}
      {...plot}
    >
      <svg
        aria-hidden="true"
        viewBox={`${-1 - PAD} ${-1 - PAD} ${2 + 2 * PAD} ${2 + 2 * PAD}`}
        className="block size-full overflow-visible"
      >
        {/* A gap from the middle out along each edge between two slices; none for a whole. */}
        <GapMask
          id={gaps}
          box={[-1 - PAD, -1 - PAD, 2 + 2 * PAD, 2 + 2 * PAD]}
          cuts={n > 1 ? angles.map(([a0]) => `M0,0 L${point(1 + PAD, a0)}`) : []}
        />
        <g mask={`url(#${gaps})`}>
          {slices.map((s, k) => (
            <path
              key={s.name}
              d={slicePath(angles[k][0], angles[k][1], donut)}
              fill={s.color}
              opacity={active == null || active === k ? 1 : 0.35}
              className="transition-opacity"
              data-slice={s.name}
              {...hover(k)}
            />
          ))}
        </g>
      </svg>
      {donut && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
        >
          {type && (
            <span className={`font-bold text-ink-strong tabular-nums ${type[0]}`}>{middle}</span>
          )}
          {type && <span className="text-label text-ink-soft">{labels.total}</span>}
        </div>
      )}
      {active != null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute size-0"
          style={anchor(active)}
        >
          <div
            ref={tip}
            data-tooltip
            className={`${chartTooltipClass} bottom-2 left-0 -translate-x-1/2`}
            style={{ transform: `translateX(${shift}px)` }}
          >
            {tooltip(active)}
          </div>
        </div>
      )}
    </div>
  )
  const key = (
    <ul
      className={`flex max-w-80 min-w-44 flex-1 flex-col gap-1.5 ${compact ? 'text-xs' : 'text-ui-sm'} ${fill ? '@max-[28rem]:max-w-none @max-[28rem]:flex-none' : ''}`}
    >
      {slices.map((s, k) => (
        <li
          key={s.name}
          className={`flex items-center gap-2 transition-opacity ${active == null || active === k ? '' : 'opacity-50'}`}
        >
          <Swatch color={s.color} />
          <span className="min-w-0 flex-1 truncate text-ink">{s.name}</span>
          <span className="font-bold text-ink-strong tabular-nums">{format(s.value)}</span>
          <span className="w-10 text-right text-ink-soft tabular-nums">
            {share(s.value, total)}
          </span>
        </li>
      ))}
      {donut && !type && (
        <li className="flex justify-between gap-2 border-t border-line pt-1.5">
          <span className="text-ink">{labels.total}</span>
          <span className="font-bold text-ink-strong tabular-nums">{format(total)}</span>
        </li>
      )}
    </ul>
  )

  const chart = (
    <div
      ref={bounds}
      className={`relative flex items-center gap-y-4 ${compact ? 'gap-x-4' : 'gap-x-6'} ${fill ? 'h-full @max-[28rem]:flex-col @max-[28rem]:items-stretch' : `flex-wrap ${props.className ?? ''}`}`}
      data-chart="pie"
    >
      {fill ? (
        <div ref={slot} className="grid min-h-24 min-w-0 flex-1 place-items-center self-stretch">
          {pie}
        </div>
      ) : (
        pie
      )}
      {key}
      <ChartLive>{cursor?.by === 'key' && tooltip(cursor.at)}</ChartLive>
    </div>
  )
  // A narrow box stacks the key under the pie, so the box is the container it measures.
  return fill ? <div className={`@container h-full ${props.className ?? ''}`}>{chart}</div> : chart
}
