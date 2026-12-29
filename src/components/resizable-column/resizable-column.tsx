import { useCallback, useEffect, useRef, useState } from 'react'
import { ResizeHandle } from '../../primitives/resize-handle'
import { useResizablePanel } from '../../hooks/useResizablePanel'
import { observeSize } from '../../lib/observeSize'
import { widthForKey } from '../../lib/splitterKeys'
import type { ResizableColumnProps } from './types'

/**
 * A right-hand column with a drag handle on its left edge, for splitting a
 * card into chat + document panes. Clamps against its parent's rect so the
 * sibling column always keeps `minRemainder` px. Shared by the demo's
 * reference pane and the widget's split view.
 */
export function ResizableColumn({
  initial,
  storageKey,
  minWidth = 280,
  minRemainder = 280,
  'aria-label': ariaLabel = 'Resize panel',
  className = '',
  children,
}: ResizableColumnProps) {
  const { width, dragging, startResize, resizeTo } = useResizablePanel({ initial, storageKey })
  const ref = useRef<HTMLDivElement>(null)
  /** The widest the column may be, which moves with its parent. Undefined until laid out. */
  const widest = useCallback(() => {
    const across = ref.current?.parentElement?.getBoundingClientRect().width
    return across ? Math.max(minWidth, across - minRemainder) : undefined
  }, [minWidth, minRemainder])
  // Held for a screen reader, which is told the range before any key is pressed.
  const [max, setMax] = useState<number>()
  useEffect(() => {
    const parent = ref.current?.parentElement
    if (parent) return observeSize(() => setMax(widest()), parent)
  }, [widest])
  // What is drawn can be narrower than what was asked for, in a parent too small for it.
  const shown = Math.max(minWidth, Math.min(max ?? width, width))

  return (
    <div ref={ref} style={{ width }} className={`relative shrink-0 ${className}`}>
      <ResizeHandle
        active={dragging}
        aria-label={ariaLabel}
        value={shown}
        min={minWidth}
        max={max ?? shown}
        onKeyDown={(e) => {
          const limit = widest()
          // The handle is on the left, so the left arrow is the one that widens.
          const next = widthForKey(e.key, {
            width: Math.min(limit ?? width, width),
            min: minWidth,
            max: limit ?? width,
            grow: 'ArrowLeft',
          })
          if (next === null) return
          e.preventDefault()
          resizeTo(next)
        }}
        onPointerDown={(e) =>
          startResize(e, (clientX) => {
            const parent = ref.current?.parentElement?.getBoundingClientRect()
            if (!parent) return width
            return Math.max(minWidth, Math.min(parent.width - minRemainder, parent.right - clientX))
          })
        }
      />
      {children}
    </div>
  )
}
