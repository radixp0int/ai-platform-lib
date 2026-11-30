import { useState } from 'react'
import type { ColumnChartProps } from './types'

/**
 * One bar a day (or an hour), accent, rounded at the top. `part` draws a share
 * of each bar solid and the rest faint, for one type out of the total.
 */
export function ColumnChart({
  label,
  labels,
  values,
  part,
  height = 160,
  describe,
}: ColumnChartProps) {
  const [hover, setHover] = useState<number | null>(null)
  const peak = Math.max(2, Math.ceil(Math.max(1, ...values) / 2) * 2)
  const n = labels.length
  const gap = n > 20 ? 3 : n > 10 ? 6 : 12
  const every = n <= 7 ? 1 : Math.ceil(n / 5)
  return (
    <div className="flex flex-col gap-2" data-chart="columns">
      <div className="relative ml-[30px]" style={{ height }} role="img" aria-label={label}>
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
          {values.map((v, j) => {
            const whole = (v / peak) * height
            const solid = part ? (part[j] / peak) * height : whole
            return (
              <div
                key={j}
                className="relative flex h-full flex-1 items-end justify-center"
                onPointerEnter={() => setHover(j)}
                onPointerLeave={() => setHover(null)}
                data-column={labels[j]}
              >
                <div
                  className="flex w-[72%] max-w-[60px] min-w-1 flex-col-reverse gap-[2px]"
                  style={{ height: whole }}
                >
                  {solid > 0 && (
                    <span
                      className={`block shrink-0 bg-accent ${solid >= whole ? 'rounded-t-[4px]' : ''}`}
                      style={{ height: solid }}
                    />
                  )}
                  {whole - solid > 0.5 && (
                    <span className="block min-h-0 flex-1 rounded-t-[4px] bg-accent/20" />
                  )}
                </div>
                {hover === j && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 min-w-36 -translate-x-1/2 rounded-control border border-line bg-panel-solid px-2.5 py-1.5 text-xs whitespace-nowrap text-ink shadow-lg shadow-(color:--shadow-menu)">
                    {describe(j)}
                  </div>
                )}
              </div>
            )
          })}
        </div>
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
