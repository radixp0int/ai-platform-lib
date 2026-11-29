import { useState, type PointerEvent } from 'react'
import { DASH } from './dash'
import { LineKey } from './line-key'
import type { LineChartProps } from './types'

const W = 600

/** Five x labels at most, the first and last always among them. */
function xTicks(labels: readonly string[]) {
  const n = labels.length
  if (n <= 7) return labels.map((_, i) => i)
  return [0, Math.round((n - 1) / 4), Math.round((n - 1) / 2), Math.round(((n - 1) * 3) / 4), n - 1]
}

/**
 * A line chart over a run of labels: thin accent lines, a recessive grid, the
 * y ticks on the left and five x labels under it. Hovering shows a crosshair,
 * a marker on each line and the values. `area` shades under a single line.
 */
export function LineChart({
  label,
  series,
  labels,
  min,
  max,
  ticks,
  format,
  height = 180,
  area = false,
  endMarker = false,
}: LineChartProps) {
  const [hover, setHover] = useState<number | null>(null)
  const n = labels.length
  const y = (v: number) => height - ((v - min) / (max - min)) * (height - 8)
  const x = (k: number) => (n === 1 ? W / 2 : (k / (n - 1)) * W)
  const path = (values: readonly number[]) =>
    values.map((v, k) => `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const pct = (px: number, of: number) => `${((px / of) * 100).toFixed(2)}%`
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const k = Math.round(((event.clientX - box.left) / box.width) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, k)))
  }
  const tipX = hover == null ? 0 : (x(hover) / W) * 100
  const tipTop = hover == null ? 0 : Math.min(...series.map((s) => y(s.values[hover])))

  return (
    <div className="flex flex-col gap-2" data-chart="line">
      <div className="relative" style={{ height }}>
        {ticks.map((t) => (
          <span
            key={t}
            aria-hidden="true"
            className="absolute left-0 w-[34px] -translate-y-1/2 text-right text-[11px] text-ink-soft tabular-nums"
            style={{ top: pct(y(t), height) }}
          >
            {format(t)}
          </span>
        ))}
        <div
          className="absolute inset-y-0 right-0 left-10"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <svg
            viewBox={`0 0 ${W} ${height}`}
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
            {area && series[0] && (
              <path
                d={`${path(series[0].values)} L${x(n - 1)},${height} L${x(0)},${height} Z`}
                fill="currentColor"
                fillOpacity={0.1}
              />
            )}
            {series.map((s) => (
              <path
                key={s.name}
                d={path(s.values)}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={DASH[s.dash ?? 'solid']}
                vectorEffect="non-scaling-stroke"
                data-series={s.name}
              />
            ))}
            {hover != null && (
              <path
                d={`M${x(hover).toFixed(1)},0 V${height}`}
                stroke="var(--ink-soft)"
                strokeWidth={1}
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {endMarker && series[0] && hover == null && (
            <Marker left={(x(n - 1) / W) * 100} top={(y(series[0].values[n - 1]) / height) * 100} />
          )}
          {hover != null && (
            <>
              {series.map((s) => (
                <Marker key={s.name} left={tipX} top={(y(s.values[hover]) / height) * 100} />
              ))}
              <div
                role="status"
                className="pointer-events-none absolute z-10 min-w-36 rounded-control border border-line bg-panel-solid px-2.5 py-1.5 text-xs leading-relaxed whitespace-nowrap text-ink shadow-lg shadow-(color:--shadow-menu)"
                style={{
                  left: `${tipX}%`,
                  top: `${(tipTop / height) * 100}%`,
                  transform: `translate(${tipX < 14 ? '-10%' : tipX > 86 ? '-90%' : '-50%'}, calc(-100% - 12px))`,
                }}
              >
                <div className="font-bold text-ink-strong">{labels[hover]}</div>
                {series.map((s) => (
                  <div key={s.name} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-ink-soft">
                      {series.length > 1 && <LineKey dash={s.dash} />}
                      {s.name}
                    </span>
                    <b className="font-bold text-ink-strong tabular-nums">
                      {format(s.values[hover])}
                    </b>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between pl-10 text-[11px] text-ink-soft tabular-nums"
      >
        {xTicks(labels).map((k) => (
          <span key={k}>{labels[k]}</span>
        ))}
      </div>
    </div>
  )
}

function Marker({ left, top }: { left: number; top: number }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-accent ring-2 ring-panel-solid"
      style={{ left: `${left}%`, top: `${top}%` }}
    />
  )
}
