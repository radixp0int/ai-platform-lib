import { Fragment, useRef, type ReactNode } from 'react'
import { chartTooltipClass, useChartTooltip } from '../../hooks/useChartTooltip'
import { formatNumber, withUnit } from '../../lib/numbers'
import { withDefaults } from '../../lib/withDefaults'
import {
  ChartEmpty,
  ChartLive,
  DEFAULT_SIZE,
  flushPitch,
  LabelProbe,
  labelled,
  useBox,
  useCompact,
  useLabelStep,
  XAxisTitle,
  Y_TITLE_ROOM,
  YAxisTitle,
} from '../chart-kit'
import { extent, FLOOR, shade, strength } from './scale'
import type { HeatmapProps } from './types'

type Cell = { row: number; column: number }

/**
 * A grid of cells, each shaded by its value: one hue, more is stronger. The
 * scale above it says what the lightest and darkest shades stand for. A cell
 * with no value is an empty outline, so missing never reads as low.
 *
 * The plot takes focus: the arrow keys move between cells, Home and End jump
 * to the ends of the row, Esc puts the tooltip away. A cell's tooltip opens
 * below it in the top half of the grid and above it in the bottom half, and
 * slides back in from either side, so it stays inside the chart. With no
 * rows, no columns or no value in any cell it shows `empty` in its place.
 */
export function Heatmap(props: HeatmapProps) {
  const {
    label,
    rows,
    columns,
    values,
    unit,
    color = 'var(--color-accent)',
    legend = true,
    cellHeight: givenCell,
    xTitle,
    yTitle,
  } = props
  const format = props.format ?? formatNumber
  const labels = withDefaults({ noData: 'No data' }, props.labels)
  const domain = props.domain ?? extent(values)
  const n = columns.length
  const lastRow = rows.length - 1
  const lastColumn = n - 1

  // The arrows move a cell at a time; Home and End go to the ends of the row.
  // From no cell, forward keys start at the first and back keys at the last.
  const { cursor, shift, bounds, tip, hover, plot } = useChartTooltip<Cell>(
    (key, at) => {
      if (lastRow < 0 || lastColumn < 0) return null
      const row =
        at?.row ?? (key === 'ArrowLeft' || key === 'ArrowUp' || key === 'End' ? lastRow : 0)
      const column = at?.column ?? (key === 'ArrowLeft' || key === 'ArrowUp' ? lastColumn : 0)
      if (!at && /^Arrow/.test(key)) return { row, column }
      if (key === 'ArrowRight') return { row, column: Math.min(lastColumn, column + 1) }
      if (key === 'ArrowLeft') return { row, column: Math.max(0, column - 1) }
      if (key === 'ArrowDown') return { row: Math.min(lastRow, row + 1), column }
      if (key === 'ArrowUp') return { row: Math.max(0, row - 1), column }
      if (key === 'Home') return { row, column: 0 }
      if (key === 'End') return { row, column: lastColumn }
      return null
    },
    (at) => at.row < rows.length && at.column < n,
  )
  const active = cursor?.at

  // The foot's labels, thinned to fit: measured against the widest of them.
  const probe = useRef<HTMLSpanElement>(null)
  // Measured, so a narrow grid draws compact: shorter cells, unless given a height.
  const [, grid] = useBox(true, bounds)
  // The gaps close on a long run of columns, or they alone would use up the width.
  const gap = grid.width > 0 ? Math.min(2, grid.width / (6 * n)) : 2
  const step = useLabelStep(
    bounds,
    probe,
    n,
    (el) => {
      const cell = el.querySelector<HTMLElement>('[data-column]')?.getBoundingClientRect().width
      if (!cell) return undefined
      // A cell's width and the gap after it; the last label is set flush with its cell's edge.
      return flushPitch(cell + gap, cell, probe.current?.getBoundingClientRect().width ?? 0)
    },
    n <= 12 ? 1 : Math.ceil(n / 8),
  )
  const compact = useCompact(grid.width)
  const cellHeight = givenCell ?? DEFAULT_SIZE.cell[compact ? 'compact' : 'full']

  // No cells, or not one with a value: nothing to shade.
  const blank = !values.some((row) => row.some((v) => typeof v === 'number' && Number.isFinite(v)))
  if (!rows.length || !n || blank) {
    return (
      <ChartEmpty
        className={props.className}
        label={label}
        height={Math.max(120, rows.length * (cellHeight + 2))}
      >
        {props.empty}
      </ChartEmpty>
    )
  }

  const value = (r: number, c: number): number | null => {
    const v = values[r]?.[c]
    return typeof v === 'number' && Number.isFinite(v) ? v : null
  }

  const tooltip = (r: number, c: number): ReactNode => {
    if (props.describe) return props.describe(r, c)
    const v = value(r, c)
    return (
      <>
        <div className="font-bold text-ink-strong">
          {rows[r]} · {columns[c]}
        </div>
        <div className="text-ink-soft tabular-nums">
          {v == null ? labels.noData : withUnit(format(v), unit)}
        </div>
      </>
    )
  }

  return (
    <div className={`relative flex flex-col gap-3 ${props.className ?? ''}`} data-chart="heatmap">
      {legend && (
        <div className="flex items-center gap-2 text-xs text-ink-soft" data-scale>
          <span className="tabular-nums">{format(domain[0])}</span>
          <span
            aria-hidden="true"
            className="h-2 w-24 rounded-full"
            style={{
              background: `linear-gradient(to right, ${shade(color, FLOOR)}, ${shade(color, 1)})`,
            }}
          />
          <span className="tabular-nums">{withUnit(format(domain[1]), unit)}</span>
        </div>
      )}
      <div
        ref={bounds}
        className="grid items-center rounded-control"
        style={{
          // The row names take what they need, to two fifths of the chart, then are cut short.
          gridTemplateColumns: `${yTitle ? `${Y_TITLE_ROOM}px ` : ''}fit-content(40%) repeat(${n}, minmax(0, 1fr))`,
          columnGap: gap,
          rowGap: 2,
        }}
        role="group"
        aria-roledescription="chart"
        aria-label={label}
        tabIndex={0}
        {...plot}
      >
        {yTitle && (
          // Up the left of every row, reading bottom to top.
          <div
            className="relative self-stretch"
            style={{ gridColumn: 1, gridRow: `1 / span ${rows.length}` }}
          >
            <YAxisTitle>{yTitle}</YAxisTitle>
          </div>
        )}
        {rows.map((rowLabel, r) => (
          <Fragment key={r}>
            <span
              aria-hidden="true"
              className="min-w-0 truncate pr-2 text-right text-label text-ink-soft"
              title={String(rowLabel)}
            >
              {rowLabel}
            </span>
            {columns.map((columnLabel, c) => {
              const v = value(r, c)
              const on = active?.row === r && active.column === c
              return (
                <div
                  key={c}
                  data-row={rowLabel}
                  data-column={columnLabel}
                  data-value={v ?? undefined}
                  className={`relative ${gap < 1 ? '' : 'rounded-mark'} ${v == null ? 'border border-dashed border-line' : ''} ${on ? 'z-10 outline-2 outline-offset-1 outline-ink-strong' : ''}`}
                  style={{
                    height: cellHeight,
                    background: v == null ? undefined : shade(color, strength(v, domain)),
                  }}
                  {...hover({ row: r, column: c })}
                >
                  {on && (
                    <div
                      ref={tip}
                      data-tooltip
                      aria-hidden="true"
                      className={`${chartTooltipClass} left-1/2 -translate-x-1/2 transition-none ${
                        // One row has no rows under it to hang over, so it opens upward.
                        rows.length > 1 && r < rows.length / 2
                          ? 'top-full mt-1.5'
                          : 'bottom-full mb-1.5'
                      }`}
                      style={{ transform: `translateX(${shift}px)` }}
                    >
                      {tooltip(r, c)}
                    </div>
                  )}
                </div>
              )
            })}
          </Fragment>
        ))}
        {yTitle && <span aria-hidden="true" />}
        <span aria-hidden="true" />
        {columns.map((columnLabel, c) => (
          // Centred under its column; the last, if wider than its column, runs back left
          // rather than past the chart's edge.
          <span
            key={c}
            aria-hidden="true"
            className={`flex pt-1 text-label whitespace-nowrap text-ink-soft ${c === lastColumn ? 'justify-end' : 'justify-center'}`}
          >
            {labelled(c, n, step) && (
              <span className="min-w-full shrink-0 text-center">{columnLabel}</span>
            )}
          </span>
        ))}
        {xTitle && (
          <XAxisTitle style={{ gridColumn: `${yTitle ? 3 : 2} / -1` }}>{xTitle}</XAxisTitle>
        )}
      </div>
      <ChartLive>{cursor?.by === 'key' && tooltip(cursor.at.row, cursor.at.column)}</ChartLive>
      <LabelProbe ref={probe} labels={columns} />
    </div>
  )
}
