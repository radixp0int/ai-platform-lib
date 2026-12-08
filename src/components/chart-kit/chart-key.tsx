import { Swatch } from './swatch'
import type { ChartKeyProps } from './types'

/** A chart's key: each series' mark and name, in a row that wraps; closer and smaller, compact. */
export function ChartKey({ items, compact = false, className = '' }: ChartKeyProps) {
  return (
    <ul
      className={`flex flex-wrap gap-y-1.5 text-ink-soft ${compact ? 'gap-x-3 text-[11px]' : 'gap-x-4 text-[12px]'} ${className}`}
    >
      {items.map(({ name, ...mark }) => (
        <li key={name} className="flex items-center gap-1.5">
          <Swatch {...mark} />
          {name}
        </li>
      ))}
    </ul>
  )
}
