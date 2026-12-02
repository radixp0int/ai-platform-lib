import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { ColumnChartProps, ColumnSeries } from './types'

/** Which column is showing its tooltip, and whether a pointer or the keys put it there. */
type Active = { index: number; by: 'pointer' | 'key' }

/**
 * One bar a day (or an hour), accent, rounded at the top. `part` draws a share
 * of each bar solid and the rest faint, for one type out of the total. `series`
 * stacks each bar into its types instead.
 *
 * The plot takes focus: ← → step through the columns, Home and End jump to the
 * ends, Esc puts the tooltip away. The tooltip stays inside the chart, however
 * near the edge its column is.
 */
export function ColumnChart(props: ColumnChartProps) {
  const { label, labels, height = 160 } = props
  const series = props.series
  const n = labels.length
  const totals = series
    ? labels.map((_, j) => series.reduce((sum, s) => sum + Math.max(0, s.values[j] ?? 0), 0))
    : (props.values ?? [])
  const peak = Math.max(2, Math.ceil(Math.max(1, ...totals) / 2) * 2)
  const gap = n > 20 ? 3 : n > 10 ? 6 : 12
  const every = n <= 7 ? 1 : Math.ceil(n / 5)

  const [active, setActive] = useState<Active | null>(null)
  const [shift, setShift] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)

  // A tooltip centred on a column near either end would run past the chart, and
  // out of its card. Measure it where it would sit, then slide it back in.
  const index = active?.index
  useLayoutEffect(() => {
    const tipEl = tip.current
    const rootBox = root.current?.getBoundingClientRect()
    const columnBox = tipEl?.parentElement?.getBoundingClientRect()
    if (!tipEl || !rootBox || !columnBox) return setShift(0)
    const centre = columnBox.left + columnBox.width / 2
    const half = tipEl.offsetWidth / 2
    const inFromLeft = Math.max(0, rootBox.left - (centre - half))
    const inFromRight = Math.min(0, rootBox.right - (centre + half))
    setShift(inFromLeft || inFromRight)
  }, [index])

  const tooltip = (j: number): ReactNode =>
    props.describe ? (
      props.describe(j)
    ) : series ? (
      <StackedTip label={labels[j]} total={totals[j]} series={series} index={j} />
    ) : null

  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = n - 1
    const at = active?.index
    if (e.key === 'Escape') {
      if (active) {
        e.stopPropagation()
        setActive(null)
      }
      return
    }
    const next =
      e.key === 'ArrowRight'
        ? at == null
          ? 0
          : Math.min(last, at + 1)
        : e.key === 'ArrowLeft'
          ? at == null
            ? last
            : Math.max(0, at - 1)
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null
    if (next == null || n === 0) return
    e.preventDefault()
    setActive({ index: next, by: 'key' })
  }

  return (
    <div ref={root} className={`flex flex-col ${series ? 'gap-3' : 'gap-2'}`} data-chart="columns">
      {series && props.legend !== false && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink-soft">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-[3px]"
                style={{ background: s.color }}
              />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative ml-[30px] rounded-control"
        style={{ height }}
        role="group"
        aria-roledescription="chart"
        aria-label={label}
        tabIndex={0}
        onKeyDown={step}
        onBlur={() => setActive((a) => (a?.by === 'key' ? null : a))}
      >
        {[0, peak / 2, peak].map((t) => (
          <span key={t} aria-hidden="true">
            <span
              className="absolute inset-x-0 h-px bg-line"
              style={{ bottom: (t / peak) * height }}
            />
            <span
              className="absolute -left-[30px] w-6 translate-y-1/2 text-right text-[11px] text-ink-soft tabular-nums"
              style={{ bottom: (t / peak) * height }}
            >
              {t}
            </span>
          </span>
        ))}
        <div className="absolute inset-0 flex items-end" style={{ gap }}>
          {totals.map((total, j) => {
            const whole = (total / peak) * height
            const solid = props.part ? ((props.part[j] ?? 0) / peak) * height : whole
            const keyed = active?.by === 'key' && active.index === j
            return (
              <div
                key={j}
                className={`relative flex h-full flex-1 items-end justify-center rounded-control ${keyed ? 'bg-tint/8' : ''}`}
                onPointerEnter={() => setActive({ index: j, by: 'pointer' })}
                onPointerLeave={() => setActive((a) => (a?.by === 'pointer' ? null : a))}
                data-column={labels[j]}
              >
                <div
                  className="flex w-[72%] max-w-[60px] min-w-1 flex-col-reverse gap-[2px]"
                  style={{ height: whole }}
                >
                  {series ? (
                    <Stack series={series} index={j} />
                  ) : (
                    <>
                      {solid > 0 && (
                        <span
                          className={`block shrink-0 bg-accent ${solid >= whole ? 'rounded-t-[4px]' : ''}`}
                          style={{ height: solid }}
                        />
                      )}
                      {whole - solid > 0.5 && (
                        <span className="block min-h-0 flex-1 rounded-t-[4px] bg-accent/20" />
                      )}
                    </>
                  )}
                </div>
                {active?.index === j && (
                  <div
                    ref={tip}
                    data-tooltip
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 min-w-36 -translate-x-1/2 transition-none rounded-control border border-line bg-panel-solid px-2.5 py-1.5 text-xs whitespace-nowrap text-ink shadow-lg shadow-(color:--shadow-menu)"
                    style={{ transform: `translateX(${shift}px)` }}
                  >
                    {tooltip(j)}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      {/* The keys' tooltip, said aloud; the pointer's is for the eye alone. */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {active?.by === 'key' && tooltip(active.index)}
      </div>
      <div aria-hidden="true" className="ml-[30px] flex" style={{ gap }}>
        {labels.map((l, j) => (
          <span key={j} className="flex-1 text-center text-[11px] whitespace-nowrap text-ink-soft">
            {(j % every === 0 && n - 1 - j >= Math.ceil(every / 2)) || j === n - 1 ? l : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * One column's types, the first at the foot. Each takes its share of the
 * column's height, so the top lands on the gridline its total names.
 */
function Stack({ series, index }: { series: readonly ColumnSeries[]; index: number }) {
  const shares = series.map((s) => Math.max(0, s.values[index] ?? 0))
  const top = shares.findLastIndex((v) => v > 0)
  return shares.map((v, k) =>
    v > 0 ? (
      <span
        key={series[k].name}
        data-segment={series[k].name}
        className={`block min-h-0 ${k === top ? 'rounded-t-[4px]' : ''}`}
        style={{ flex: `${v} 1 0%`, background: series[k].color }}
      />
    ) : null,
  )
}

/** The default tooltip of a stacked column: its label and total, then each type. */
function StackedTip({
  label,
  total,
  series,
  index,
}: {
  label: string
  total: number
  series: readonly ColumnSeries[]
  index: number
}) {
  return (
    <>
      <div className="flex justify-between gap-3 font-bold text-ink-strong">
        <span>{label}</span>
        <span className="tabular-nums">{total}</span>
      </div>
      {[...series].reverse().map((s) => (
        <div key={s.name} className="flex justify-between gap-3 text-ink-soft">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-[2px]"
              style={{ background: s.color }}
            />
            {s.name}
          </span>
          <span className="tabular-nums">{s.values[index] ?? 0}</span>
        </div>
      ))}
    </>
  )
}
