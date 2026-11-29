import type { SplitBarProps } from './types'

const fills = { accent: 'bg-accent', soft: 'bg-accent/45', rest: 'bg-line' }

/**
 * A whole split into its parts, as one bar with a legend that gives each
 * figure. The bar is a picture named by those figures.
 */
export function SplitBar({
  parts,
  format = (n) => n.toLocaleString('en-US'),
  className = '',
}: SplitBarProps) {
  const total = Math.max(
    1,
    parts.reduce((sum, p) => sum + p.value, 0),
  )
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div
        role="img"
        aria-label={parts.map((p) => `${format(p.value)} ${p.label.toLowerCase()}`).join(', ')}
        className="flex h-3.5 gap-[2px] overflow-hidden rounded-[4px]"
      >
        {parts.map((p) => (
          <span
            key={p.label}
            data-part={p.label}
            className={`block h-full ${fills[p.tone ?? 'accent']}`}
            style={{ width: `${Math.max(p.min ?? 0, (p.value / total) * 100)}%` }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-ink">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`size-2.5 rounded-[3px] ${fills[p.tone ?? 'accent']}`}
            />
            <b className="font-extrabold text-ink-strong tabular-nums">{format(p.value)}</b>{' '}
            {p.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
