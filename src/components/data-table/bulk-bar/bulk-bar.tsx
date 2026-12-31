import type { ReactNode } from 'react'
import { Button } from '../../../primitives/button'

/**
 * The bar that appears once rows are selected.
 *
 * It replaces nothing and pushes the table down rather than floating over it.
 * A bar that overlays the first row hides the thing you just selected, and on
 * a short result set that is most of what is on screen.
 *
 * The count is the first thing in it because "apply to 2" and "apply to 1,284"
 * are different decisions, and a select-all that quietly spanned every page is
 * exactly where destructive bulk actions go wrong.
 *
 * A screen reader hears the count from a region that has to be in the page before its words
 * are. Keep the bar mounted and pass `open`, or the first selection is not announced.
 */
export function BulkBar({
  className = '',
  onClear,
  clearLabel,
  countLabel,
  children,
  open = true,
}: {
  className?: string
  /** Drops the selection. */
  onClear: () => void
  /** Words on the button that does. */
  clearLabel: string
  /** How many rows are selected, already worded. */
  countLabel: string
  children?: ReactNode
  /** Whether the bar shows. Shut, only its empty live region stays, out of sight. */
  open?: boolean
}) {
  return (
    <div
      className={
        open
          ? `flex flex-wrap items-center gap-2.5 rounded-control bg-brand-solid px-3.5 py-2 ${className}`
          : 'sr-only'
      }
    >
      <span
        aria-live="polite"
        aria-atomic="true"
        className="text-ui-sm font-extrabold text-on-brand-solid"
      >
        {open ? countLabel : null}
      </span>
      {open && (
        <>
          <span aria-hidden="true" className="h-4 w-px bg-on-brand-solid/28" />
          {children}
          <span className="grow" />
          <Button variant="inverse" size="sm" onClick={onClear}>
            {clearLabel}
          </Button>
        </>
      )}
    </div>
  )
}
