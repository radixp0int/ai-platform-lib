import type { ReactNode } from 'react'

export type PopoverAlign = 'start' | 'end' | 'side' | 'above' | 'above-end'

export type PopoverProps = {
  /** The control the panel hangs from. Nothing renders until it is mounted. */
  anchor: HTMLElement | null
  /** Whether the popover is showing, controlled. */
  open: boolean
  /**
   * Called with `false` on Escape, on a press outside both the panel and the
   * anchor, and when Tab or Shift+Tab leaves the panel past its last or first
   * control.
   */
  onOpenChange?: (open: boolean) => void
  /**
   * The old name of `onOpenChange`.
   * @deprecated Renamed to `onOpenChange`. Goes after one release.
   */
  onClose?: () => void
  /** Accessible name for the panel. */
  label: string
  /** Width in pixels. The panel is fixed-width so it can be placed before it paints. */
  width: number
  /**
   * Where the panel sits. `start` and `end` hang below the anchor, lined up
   * with its left or right edge. `side` opens to the anchor's right, level
   * with its top — for a control in a narrow rail. `above` rises from an
   * anchor pinned to the bottom of the screen. `above-end` rises too, lined up
   * with the anchor's right edge — for a row menu near the bottom of a list.
   */
  align?: PopoverAlign
  /** `dialog` for a panel of mixed content, `menu` for a list of actions. */
  role?: 'dialog' | 'menu'
  className?: string
  children: ReactNode
}
