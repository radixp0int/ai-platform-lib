import { ChartEmpty } from '../chart-kit'
import type { BarListProps, BarRow } from './types'

/**
 * Names, bars and values in rows: a ranking. With `onSelect` each row is a
 * toggle button, pressed for `selected`. With no rows it shows `empty`.
 */
export function BarList({
  className = '',
  label,
  rows,
  // Three decimals would write a small value as 0: those are given three figures instead.
  format = (n) =>
    n.toLocaleString(
      'en-US',
      n !== 0 && Math.abs(n) < 0.01 ? { maximumSignificantDigits: 3 } : undefined,
    ),
  selected,
  onSelect,
  nameWidth = '150px',
  empty,
}: BarListProps) {
  if (!rows.length) {
    return (
      <ChartEmpty className={className} label={label} height={96}>
        {empty}
      </ChartEmpty>
    )
  }
  // A value that is not a number above zero has no length: it draws an empty bar.
  const length = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)
  const top = rows.reduce((a, r) => (r.rest ? a : Math.max(a, length(r.value))), 0) || 1
  // One grid for the list, so the bars line up whatever the widest value takes; on a
  // narrow list the names give way first.
  const columns = `minmax(0,${nameWidth}) minmax(48px,1fr) minmax(56px,max-content)`
  const body = (row: BarRow) => (
    <>
      <span className="truncate text-ink" title={row.name}>
        {row.name}
      </span>
      <span
        aria-hidden="true"
        className={`h-3.5 rounded-r-check ${row.rest ? 'bg-series-other' : 'bg-accent'}`}
        style={{ width: `${Math.min(100, (length(row.value) / top) * 100).toFixed(1)}%` }}
      />
      <span className="text-right font-bold whitespace-nowrap text-ink-strong tabular-nums">
        {format(row.value)}
      </span>
    </>
  )
  return (
    <ul
      aria-label={label}
      className={`grid gap-x-3 ${className}`}
      style={{ gridTemplateColumns: columns }}
      data-chart="bars"
    >
      {rows.map((row) => (
        <li key={row.name} className="col-span-3 grid grid-cols-subgrid">
          {onSelect ? (
            <button
              type="button"
              aria-pressed={selected === row.name}
              onClick={() => onSelect(row.name)}
              className={`col-span-3 -mx-1.5 grid w-[calc(100%+12px)] grid-cols-subgrid items-center rounded-control px-1.5 py-1.5 text-left text-ui-sm transition hover:bg-tint/6 ${
                selected === row.name ? 'bg-tint/8 font-bold' : ''
              }`}
            >
              {body(row)}
            </button>
          ) : (
            <div className="col-span-3 grid grid-cols-subgrid items-center py-1.5 text-ui-sm">
              {body(row)}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
