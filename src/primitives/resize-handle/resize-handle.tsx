import type { ResizeHandleProps } from './types'

/**
 * A thin vertical grip pinned to a panel's left edge for drag-to-resize.
 * Presentational only — width state and the drag lifecycle live in
 * `useResizablePanel`.
 */
export function ResizeHandle({
  onPointerDown,
  active,
  className = '',
  'aria-label': ariaLabel = 'Resize panel',
  onKeyDown,
  value,
  min,
  max,
}: ResizeHandleProps) {
  // A focusable separator has to say where it is, so one without a value stays
  // out of the tab order.
  const keyed = onKeyDown != null && value != null
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      onPointerDown={onPointerDown}
      {...(keyed && {
        tabIndex: 0,
        onKeyDown,
        'aria-valuenow': Math.round(value),
        'aria-valuemin': min == null ? undefined : Math.round(min),
        'aria-valuemax': max == null ? undefined : Math.round(max),
      })}
      // The ring is drawn inside: the panel beside it may clip what stands out.
      className={`group absolute inset-y-0 left-0 z-50 w-1.5 cursor-col-resize touch-none focus-visible:-outline-offset-2 ${className}`}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0 left-0 w-0.5 transition-colors group-hover:bg-accent/60 group-focus-visible:bg-accent ${
          active ? 'bg-accent/70' : 'bg-transparent'
        }`}
      />
    </div>
  )
}
