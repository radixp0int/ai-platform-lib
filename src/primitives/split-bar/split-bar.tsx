import type { SplitBarProps } from './types'

const fills = { accent: 'bg-accent', soft: 'bg-accent/45', rest: 'bg-series-other' }

/** Past this many parts the gaps between them would eat the bar, so there are none. */
const MOST_GAPPED = 40

/** A part's size: one that is missing, not a number or below zero has none. */
const amount = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)

/**
 * A whole split into its parts, as one bar with a legend that gives each
 * figure. The bar is a picture named by those figures. With nothing to split
 * — no parts, or none above zero — the bar is an empty track and `empty`
 * stands in for the legend.
 */
export function SplitBar({
  parts,
  format = (n) => n.toLocaleString('en-US'),
  empty = 'No data to show',
  className = '',
}: SplitBarProps) {
  if (!parts.some((p) => amount(p.value) > 0)) {
    return (
      <div className={`flex flex-col gap-3 ${className}`} data-empty>
        <span
          aria-hidden="true"
          className="block h-3.5 rounded-check border border-dashed border-ink-soft/35"
        />
        <p className="text-ui-compact text-ink-soft">{empty}</p>
      </div>
    )
  }
  const total = parts.reduce((sum, p) => sum + amount(p.value), 0)
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div
        role="img"
        aria-label={parts.map((p) => `${format(p.value)} ${p.label.toLowerCase()}`).join(', ')}
        className={`flex h-3.5 overflow-hidden rounded-check ${parts.length > MOST_GAPPED ? '' : 'gap-[2px]'}`}
      >
        {parts.map((p) => (
          <span
            key={p.label}
            data-part={p.label}
            className={`block h-full ${fills[p.tone ?? 'accent']}`}
            style={{ width: `${Math.max(p.min ?? 0, (amount(p.value) / total) * 100)}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-ui-compact text-ink">
        {parts.map((p) => (
          <li key={p.label} className="flex min-w-0 items-center gap-1.5 wrap-anywhere">
            <span
              aria-hidden="true"
              className={`size-2.5 shrink-0 rounded-mark ${fills[p.tone ?? 'accent']}`}
            />
            <b className="shrink-0 font-extrabold whitespace-nowrap text-ink-strong tabular-nums">
              {format(p.value)}
            </b>{' '}
            {p.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
