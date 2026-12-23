import { Swatch } from './swatch'
import type { ChartKeyProps } from './types'

/** A chart's key: each series' mark and name, in a row that wraps; closer and smaller, compact. */
export function ChartKey({ items, compact = false, className = '' }: ChartKeyProps) {
  return (
    <ul
      className={`flex flex-wrap gap-y-1.5 text-ink-soft ${compact ? 'gap-x-3 text-label' : 'gap-x-4 text-xs'} ${className}`}
    >
      {items.map(({ name, ...mark }) => (
        <li key={name} className="flex min-w-0 items-center gap-1.5 wrap-anywhere">
          <Swatch {...mark} />
          {name}
        </li>
      ))}
    </ul>
  )
}
