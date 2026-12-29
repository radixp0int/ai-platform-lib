import type { KeyboardEvent, PointerEvent } from 'react'

export type ResizeHandleProps = {
  /** Starts the drag; pass `useResizablePanel`'s or `useResizableWidth`'s handler. */
  onPointerDown: (e: PointerEvent) => void
  /** Reflects the drag state so the grip can stay highlighted while dragging. */
  active?: boolean
  className?: string
  'aria-label'?: string
  /** The arrow keys. With `value`, it makes the grip a tab stop: without both,
   *  it is for the pointer only. */
  onKeyDown?: (e: KeyboardEvent) => void
  /** The panel's width now, in px, as a screen reader says it. */
  value?: number
  /** The narrowest the panel goes, in px. */
  min?: number
  /** The widest the panel goes, in px. */
  max?: number
}
