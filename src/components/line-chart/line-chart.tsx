import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { byPointer, chartTooltipClass, useTapAway } from '../../hooks/useChartTooltip'
import {
  AXIS_GAP,
  ChartEmpty,
  ChartKey,
  DASH,
  DEFAULT_SIZE,
  drawnHeight,
  GapMask,
  LabelProbe,
  labelled,
  seriesColor,
  TipRow,
  TipTitle,
  useAxisGutter,
  useBox,
  useCompact,
  useGapId,
  useLabelStep,
  XAxisTitle,
  Y_TITLE_ROOM,
  YAxisTitle,
} from '../chart-kit'
import { RangeBrush } from './range-brush'
import type { LineChartProps } from './types'

const W = 600

/** The stretches of indices, in order, where `has` holds: what a gap leaves of a line. */
function runs(count: number, has: (i: number) => boolean): number[][] {
  const found: number[][] = []
  for (let i = 0; i < count; i++) {
    if (!has(i)) continue
    if (i > 0 && has(i - 1)) found.at(-1)!.push(i)
    else found.push([i])
  }
  return found
}

/**
 * A line chart over a run of labels: thin accent lines, a recessive grid, the
 * y ticks on the left and x labels under it, as many as fit. Hovering shows a crosshair,
 * a marker on each line and the values. `area` shades under a single line;
 * `stacked` piles the series into bands. `height="fill"` takes the parent's
 * height, less the labels under the plot.
 *
 * `band` shades from the first line up to a second set of values, such as a
 * median up to its 95th percentile. `brush` adds a strip of the whole span
 * under the chart, with a window that picks the part to show.
 */
export function LineChart({
  label,
  labels,
  min,
  max,
  ticks,
  format,
  readout = format,
  height: given,
  area = false,
  stacked = false,
  totalLabel = 'Total',
  endMarker = false,
  empty,
  xTitle,
  yTitle,
  titles = labels,
  band: banded,
  brush,
  ...props
}: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null)
  // A finger's read-out stays when it lifts, until a tap outside the plot.
  const [touched, setTouched] = useState(false)
  const reader = useRef<HTMLDivElement>(null)
  useTapAway(reader, hover != null && touched, () => setHover(null))
  const gaps = useGapId()
  const n = labels.length
  const fill = given === 'fill'
  // The plot is measured: a filled one is drawn at the height it was laid out
  // at, so its top keeps an 8px margin, and a narrow one draws compact.
  const [plotBox, box] = useBox<HTMLDivElement>()
  const compact = useCompact(box.width)
  const usual = DEFAULT_SIZE.line[compact ? 'compact' : 'full']
  const height = given ?? usual
  const h = drawnHeight(height, box.height, usual)
  // The plot sits right of the y labels: 40px, or more for a wide one such as `$25,000`.
  const [axisProbe, gutter] = useAxisGutter(40)
  // A y title stands left of them, up the side.
  const lead = yTitle ? Y_TITLE_ROOM : 0
  // The labels along the foot, thinned to fit. The end labels sit flush with
  // the plot's edges, so the two at each end are closer than their pitch:
  // count a pitch as two thirds of itself.
  const foot = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const step = useLabelStep(
    foot,
    probe,
    n,
    (el) => {
      const across = el.getBoundingClientRect().width
      const widest = probe.current?.getBoundingClientRect().width ?? 0
      // Too narrow for a label at each end: only the last is written.
      if (n > 1 && across < widest * 2 + 8) return (widest + 8) / n
      return ((across / Math.max(1, n - 1)) * 2) / 3
    },
    n <= 7 ? 1 : Math.ceil((n - 1) / 4),
  )
  // A stack's bands take the series colours in order, unless given their own.
  const series = stacked
    ? props.series.map((s, k) => ({ ...s, color: s.color ?? seriesColor(k) }))
    : props.series
  // The read-out sits over its point, kept inside the chart, and wraps rather than pass it.
  const tip = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = tip.current
    const across = reader.current?.getBoundingClientRect().width
    if (!el || !across) return
    // The room left of the plot, over the y labels, is the chart's too.
    const spare = gutter + lead
    el.style.maxWidth = `${across + spare}px`
    const centre = (Number(el.dataset.at) / 100) * across
    const left = Math.min(across - el.offsetWidth, centre - el.offsetWidth / 2)
    el.style.left = `${Math.max(-spare, left)}px`
    el.style.transform = 'translate(0, calc(-100% - 12px))'
  })
  // The data can shrink under an open readout: with its point gone, it is put away for good.
  if (hover != null && hover >= n) setHover(null)
  const at = hover != null && hover < n ? hover : null
  // One point makes no line, so it is marked at rest too, or nothing would show.
  const marked = at ?? (n === 1 ? 0 : null)
  const y = (v: number) => h - ((v - min) / (max - min)) * (h - 8)
  const x = (k: number) => (n === 1 ? W / 2 : (k / (n - 1)) * W)
  const point = (k: number, v: number) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`
  // A missing value breaks the line there; one left on its own is drawn as a dot.
  const path = (values: readonly number[]) =>
    runs(values.length, (k) => Number.isFinite(values[k]))
      .map((run) => {
        const points = run.map((k) => point(k, values[k])).join(' L')
        return `M${points}${run.length === 1 && values.length > 1 ? ' h0' : ''}`
      })
      .join(' ')
  // Where each series' line sits: its own values, or, stacked, the top of its band.
  const tops = stacked
    ? series.map((_, k) =>
        labels.map((_, i) =>
          series
            .slice(0, k + 1)
            .reduce((sum, s) => sum + (Number.isFinite(s.values[i]) ? s.values[i] : 0), 0),
        ),
      )
    : series.map((s) => s.values)
  const stackBand = (k: number) => {
    const foot = k ? tops[k - 1] : labels.map(() => Math.max(min, 0))
    const back = foot.map((v, i) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse()
    return `${path(tops[k])} ${back.join(' ')} Z`
  }
  // The band over the first line, where both have a value.
  const upper = stacked || !series.length ? undefined : banded
  const bandColor = series[0]?.color ?? 'var(--color-accent)'
  const bandFill = () =>
    runs(
      labels.length,
      (i) => Number.isFinite(upper?.values[i]) && Number.isFinite(series[0].values[i]),
    )
      .map((run) => {
        const top = run.map((i) => point(i, upper!.values[i])).join(' L')
        const back = run.map((i) => point(i, series[0].values[i])).reverse()
        return `M${top} L${back.join(' L')} Z`
      })
      .join(' ')
  // The area under the first line, down to the foot, broken where it is.
  const areaFill = (values: readonly number[]) =>
    runs(values.length, (k) => Number.isFinite(values[k]))
      .map((run) => {
        const points = run.map((k) => point(k, values[k])).join(' L')
        return `M${points} L${x(run.at(-1)!)},${h} L${x(run[0])},${h} Z`
      })
      .join(' ')
  const pct = (px: number, of: number) => `${((px / of) * 100).toFixed(2)}%`
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const k = Math.round(((event.clientX - box.left) / box.width) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, k)))
    setTouched(byPointer(event) === 'touch')
  }
  if (!n || !series.length) {
    const blank = (
      <ChartEmpty label={label} height={height}>
        {empty}
      </ChartEmpty>
    )
    // A window with nothing in it keeps its strip, or there would be no way back.
    if (!brush) return blank
    return (
      <div className={`flex flex-col gap-2 ${fill ? 'h-full' : ''}`}>
        {blank}
        {/* Room on the left for the handle, as the y labels give elsewhere. */}
        <RangeBrush {...brush} style={{ marginLeft: 24 }} />
      </div>
    )
  }
  const tipX = at == null ? 0 : (x(at) / W) * 100
  // A series shorter than the labels has no value here: it is left out.
  const tipTop =
    at == null
      ? 0
      : Math.min(h, ...[...tops, upper?.values ?? []].map((v) => y(v[at])).filter(Number.isFinite))

  return (
    <div className={`flex flex-col gap-2 ${fill ? 'h-full' : ''}`} data-chart="line">
      {upper && (
        <ChartKey
          compact={compact}
          items={[
            ...series.map((s) => ({
              name: s.name,
              shape: 'line' as const,
              dash: s.dash,
              color: s.color,
            })),
            {
              name: upper.keyName ?? `${series[0].name} to ${upper.name}`,
              color: `color-mix(in srgb, ${bandColor} 22%, transparent)`,
            },
          ]}
        />
      )}
      <div
        ref={plotBox}
        className={`relative ${fill ? 'min-h-24 flex-1' : ''}`}
        style={fill ? undefined : { height }}
      >
        {/* The gridlines start 8px down, so the title is centred along them. */}
        {yTitle && <YAxisTitle className="pt-2">{yTitle}</YAxisTitle>}
        {ticks.map((t) => (
          <span
            key={t}
            aria-hidden="true"
            className="absolute -translate-y-1/2 text-right text-label whitespace-nowrap text-ink-soft tabular-nums"
            style={{ top: pct(y(t), h), left: lead, width: gutter - AXIS_GAP }}
          >
            {format(t)}
          </span>
        ))}
        <div
          className="absolute inset-y-0 right-0 touch-pan-y"
          style={{ left: gutter + lead }}
          ref={reader}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={(e) => byPointer(e) === 'pointer' && setHover(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${h}`}
            preserveAspectRatio="none"
            className="block h-full w-full overflow-visible text-accent"
            role="img"
            aria-label={label}
          >
            {ticks.map((t) => (
              <path
                key={t}
                d={`M0,${y(t).toFixed(1)} H${W}`}
                stroke="var(--line)"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {/* A gap along the top of each band but the last, so neighbours read as two. */}
            {stacked && (
              <>
                <GapMask
                  id={gaps}
                  box={[0, -h, W, h * 3]}
                  cuts={tops.slice(0, -1).map((values) => path(values))}
                />
                <g mask={`url(#${gaps})`}>
                  {series.map((s, k) => (
                    <path key={s.name} d={stackBand(k)} fill={s.color} data-series={s.name} />
                  ))}
                </g>
              </>
            )}
            {upper && (
              <path d={bandFill()} fill={bandColor} fillOpacity={0.18} data-band={upper.name} />
            )}
            {area && !stacked && !upper && series[0] && (
              <path
                d={areaFill(series[0].values)}
                fill={series[0].color ?? 'currentColor'}
                fillOpacity={0.1}
              />
            )}
            {!stacked &&
              series.map((s) => (
                <path
                  key={s.name}
                  d={path(s.values)}
                  fill="none"
                  stroke={s.color ?? 'currentColor'}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={DASH[s.dash ?? 'solid']}
                  vectorEffect="non-scaling-stroke"
                  data-series={s.name}
                />
              ))}
            {at != null && (
              <path
                d={`M${x(at).toFixed(1)},0 V${h}`}
                stroke="var(--ink-soft)"
                strokeWidth={1}
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {endMarker && marked == null && Number.isFinite(series[0]?.values[n - 1]) && (
            <Marker
              left={(x(n - 1) / W) * 100}
              top={(y(series[0].values[n - 1]) / h) * 100}
              color={series[0].color}
            />
          )}
          {marked != null &&
            series.map(
              (s, k) =>
                Number.isFinite(s.values[marked]) && (
                  <Marker
                    key={s.name}
                    left={(x(marked) / W) * 100}
                    top={(y(tops[k][marked]) / h) * 100}
                    color={s.color}
                  />
                ),
            )}
          {at != null && (
            <>
              <div
                ref={tip}
                role="status"
                data-at={tipX}
                className={`${chartTooltipClass} w-max leading-relaxed`}
                style={{
                  whiteSpace: 'normal',
                  // A name with no spaces breaks too, rather than spill out of the box.
                  overflowWrap: 'anywhere',
                  left: `${tipX}%`,
                  top: `${(tipTop / h) * 100}%`,
                  transform: `translate(${tipX < 14 ? '-10%' : tipX > 86 ? '-90%' : '-50%'}, calc(-100% - 12px))`,
                }}
              >
                <TipTitle>{titles[at] ?? labels[at]}</TipTitle>
                {/* A stack reads top down, as it is drawn. */}
                {(stacked ? [...series].reverse() : series).map(
                  (s) =>
                    Number.isFinite(s.values[at]) && (
                      <TipRow
                        key={s.name}
                        name={s.name}
                        value={readout(s.values[at])}
                        swatch={
                          stacked
                            ? { color: s.color }
                            : series.length > 1
                              ? { shape: 'line', dash: s.dash, color: s.color }
                              : undefined
                        }
                      />
                    ),
                )}
                {upper && Number.isFinite(upper.values[at]) && (
                  <TipRow
                    name={upper.name}
                    value={readout(upper.values[at])}
                    swatch={{ color: `color-mix(in srgb, ${bandColor} 22%, transparent)` }}
                  />
                )}
                {/* Over a gap in every series there is no total, not one of zero. */}
                {stacked && series.some((s) => Number.isFinite(s.values[at])) && (
                  <div className="mt-0.5 border-t border-line pt-0.5">
                    <TipRow name={totalLabel} value={readout(tops.at(-1)![at])} />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div
        ref={foot}
        aria-hidden="true"
        className="relative h-4 text-label text-ink-soft tabular-nums"
        style={{ marginLeft: gutter + lead }}
      >
        {labels.map((l, k) =>
          labelled(k, n, step) ? (
            <span
              key={k}
              className="absolute top-0 whitespace-nowrap"
              style={{
                left: `${(x(k) / W) * 100}%`,
                // The first and last sit flush with the plot's edges; the rest centre on their point.
                transform: `translateX(${n === 1 ? -50 : k === 0 ? 0 : k === n - 1 ? -100 : -50}%)`,
              }}
            >
              {l}
            </span>
          ) : null,
        )}
        <LabelProbe ref={probe} labels={labels} />
        <LabelProbe ref={axisProbe} labels={ticks.map((t) => format(t))} className="tabular-nums" />
      </div>
      {xTitle && <XAxisTitle style={{ marginLeft: gutter + lead }}>{xTitle}</XAxisTitle>}
      {brush && <RangeBrush {...brush} style={{ marginLeft: gutter + lead }} />}
    </div>
  )
}

function Marker({ left, top, color }: { left: number; top: number; color?: string }) {
  return (
    <span
      aria-hidden="true"
      data-marker
      className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-accent ring-2 ring-chart-surface"
      style={{ left: `${left}%`, top: `${top}%`, background: color }}
    />
  )
}
