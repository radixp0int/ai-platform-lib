import { ChartEmpty } from '../chart-kit'
import type { BarListProps, BarRow } from './types'

/**
 * Names, bars and values in rows: a ranking. With `onSelect` each row is a
 * toggle button, pressed for `selected`. With no rows it shows `empty`.
 */
export function BarList({
  label,
  rows,
  format = (n) => n.toLocaleString('en-US'),
  selected,
  onSelect,
  nameWidth = '150px',
  empty,
}: BarListProps) {
  if (!rows.length) {
    return (
      <ChartEmpty label={label} height={96}>
        {empty}
      </ChartEmpty>
    )
  }
  // A value that is not a number above zero has no length: it draws an empty bar.
  const length = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)
  const top = Math.max(1, ...rows.filter((r) => !r.rest).map((r) => length(r.value)))
  const grid = { gridTemplateColumns: `${nameWidth} minmax(0,1fr) 56px` }
  const body = (row: BarRow) => (
    <>
      <span className="truncate text-ink">{row.name}</span>
      <span
        aria-hidden="true"
        className={`h-3.5 rounded-r-check ${row.rest ? 'bg-series-other' : 'bg-accent'}`}
        style={{ width: `${Math.min(100, (length(row.value) / top) * 100).toFixed(1)}%` }}
      />
      <span className="text-right font-bold text-ink-strong tabular-nums">{format(row.value)}</span>
    </>
  )
  return (
    <ul aria-label={label} className="flex flex-col" data-chart="bars">
      {rows.map((row) => (
        <li key={row.name}>
          {onSelect ? (
            <button
              type="button"
              aria-pressed={selected === row.name}
              onClick={() => onSelect(row.name)}
              className={`-mx-1.5 grid w-[calc(100%+12px)] items-center gap-3 rounded-control px-1.5 py-1.5 text-left text-ui-small transition hover:bg-tint/6 ${
                selected === row.name ? 'bg-tint/8 font-bold' : ''
              }`}
              style={grid}
            >
              {body(row)}
            </button>
          ) : (
            <div className="grid items-center gap-3 py-1.5 text-ui-small" style={grid}>
              {body(row)}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
