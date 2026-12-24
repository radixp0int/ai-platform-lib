import type { ReactNode } from 'react'
import { IconTile } from '../../../primitives/icon-tile'
import { ProgressLine } from '../../../primitives/progress-line'

/**
 * One of the two lines for a table that is loading with its rows still on screen: one
 * under the header, one under the last row, each carrying a short orange light from left
 * to right. The rows stay as they were, readable and in place; the lines say they are
 * being refreshed without dimming, blurring or moving any of them. With no rows to keep,
 * `SkeletonRows` stand in instead.
 *
 * Drawn as a row with no height, hidden from assistive tech, that the line hangs above:
 * put the first at the end of `thead` and the second at the end of `tbody`, and each
 * sits on the border above it, wherever that is, and as wide as the table. Nothing
 * shifts when they appear. The table says it is busy with `aria-busy`; this is
 * decoration.
 *
 * With reduced motion the light does not travel: the line is lit evenly and softly.
 */
export function LoadingLine({ edge, colSpan }: { edge: 'top' | 'bottom'; colSpan: number }) {
  return (
    <tr aria-hidden="true" className="h-0">
      <td colSpan={colSpan} className="relative h-0 p-0">
        <ProgressLine
          data-loading-line={edge}
          className="pointer-events-none absolute inset-x-0 bottom-full h-0.5 bg-loading-line/18 transition-opacity duration-200 starting:opacity-0"
        />
      </td>
    </tr>
  )
}

/**
 * Loading keeps the frame and the column widths — only the cell contents go
 * grey. Swapping the whole table for a spinner throws away the one thing the
 * reader already knows (where the columns are) and makes every load feel like
 * a navigation.
 *
 * The bars fade down the list rather than shimmering. A shimmer on a dozen
 * rows at once is a lot of motion for something that usually lasts 200ms, and
 * it is the first thing to look broken under `prefers-reduced-motion`.
 */
export function SkeletonRows({
  className = '',
  rows,
  columns,
  cellClasses = [],
}: {
  className?: string
  /** How many placeholder rows. */
  rows: number
  /** How many cells in each. */
  columns: number
  /** One class string per column — the table's `hideBelow` classes, so a hidden column stays hidden here too. */
  cellClasses?: string[]
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className={`border-b border-line/70 last:border-b-0 ${className}`}>
          {Array.from({ length: columns }, (_, c) => (
            <td key={c} className={`h-13 px-4 ${cellClasses[c] ?? ''}`}>
              <span
                className="block h-2.5 rounded-full bg-ink-soft"
                style={{
                  width: `${[74, 58, 66, 44, 60][(r + c) % 5]}%`,
                  opacity: Math.max(0.05, 0.16 - r * 0.02),
                }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

type StateMessageProps = {
  className?: string
  /** Glyph in the tile above the title. */
  icon?: ReactNode
  /** `danger` for a load that failed: the tile turns red and the message is an alert. */
  tone?: 'brand' | 'danger'
  /** What happened, or what is missing. */
  title: ReactNode
  /** More detail, or what to do next. */
  body?: ReactNode
  /** Anything between the body and the actions: the filters that are on, say. */
  children?: ReactNode
  /** Buttons under the text. */
  actions?: ReactNode
  /** A CSS length, or `none`. */
  minHeight?: string
}

/**
 * A message in place of the rows: empty, no matches, or an error.
 *
 * Never shorter than `minHeight` (a little over seven rows by default). A table
 * that collapses to a thin strip when nothing comes back makes the page jump,
 * and looks broken next to the same table loading, which draws its rows at
 * full height.
 *
 * Says why it is empty and offers the way forward. "No results" on its own is a
 * dead end: the reader has to work out which of their filters did it.
 */
export function StateMessage({
  className = '',
  icon,
  tone = 'brand',
  title,
  body,
  children,
  actions,
  minHeight,
}: StateMessageProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : undefined}
      className={`flex flex-col items-center justify-center gap-3 px-6 py-12 text-center ${className}`}
      style={minHeight && minHeight !== 'none' ? { minHeight } : undefined}
    >
      {icon && (
        <IconTile tone={tone === 'danger' ? 'danger' : 'chip'} size={44}>
          {icon}
        </IconTile>
      )}
      <span className="text-body font-extrabold text-ink-strong">{title}</span>
      {body && <div className="max-w-[46ch] text-ui leading-relaxed text-ink-soft">{body}</div>}
      {children}
      {actions && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{actions}</div>
      )}
    </div>
  )
}

/** `StateMessage` as a row that spans the table. */
export function StateRow({
  className = '',
  colSpan,
  ...message
}: (StateMessageProps & {
  /** Columns the row spans: the table's count. */
  colSpan: number
}) & { className?: string }) {
  return (
    <tr className={className}>
      <td colSpan={colSpan} className="p-0">
        <StateMessage {...message} />
      </td>
    </tr>
  )
}

/** The plain empty state: a title, and optionally a line under it. */
export function EmptyRow({
  className = '',
  colSpan,
  title,
  body,
  minHeight,
}: {
  className?: string
  /** Columns the row spans: the table's count. */
  colSpan: number
  /** What is missing. */
  title: string
  /** What to do next. */
  body?: ReactNode
  /** A CSS length the row keeps, so the table does not collapse. */
  minHeight?: string
}) {
  return (
    <StateRow
      className={className}
      colSpan={colSpan}
      title={title}
      body={body}
      minHeight={minHeight}
    />
  )
}
