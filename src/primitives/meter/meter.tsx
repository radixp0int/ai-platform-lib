import type { MeterProps } from './types'

const count = (value: number, max: number) =>
  `${value.toLocaleString('en-US')} of ${max.toLocaleString('en-US')}`

/**
 * How much of something is used: the figures in words, a thin bar under them,
 * and a note once it is nearly all used. The words carry the meaning; the bar
 * is for scanning down a column.
 */
export function Meter({
  value,
  max,
  format = count,
  warnAt = 0.9,
  note,
  className = '',
}: MeterProps) {
  const share = max ? value / max : 0
  return (
    <span className={`flex min-w-0 flex-col gap-1.5 text-ui-compact ${className}`}>
      <span className="truncate tabular-nums">
        {format(value, max)}
        {note != null && share >= warnAt && (
          <span className="font-semibold text-ink-soft"> · {note}</span>
        )}
      </span>
      <span aria-hidden="true" className="block h-1 overflow-hidden rounded-full bg-chip">
        <span
          className="block h-full rounded-full bg-brand-solid"
          style={{ width: `${Math.min(100, Math.max(0, Math.round(share * 100)))}%` }}
        />
      </span>
    </span>
  )
}
