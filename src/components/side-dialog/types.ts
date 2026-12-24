import type { ReactNode } from 'react'
export type SideDialogProps = {
  /** Whether the dialog is showing, controlled. */
  open: boolean
  /** Called with `false` when the reader closes or dismisses it. */
  onOpenChange?: (open: boolean) => void
  /**
   * The old name of `onOpenChange`.
   * @deprecated Renamed to `onOpenChange`. Goes after one release.
   */
  onClose?: () => void
  /** The heading, which also names the dialog. */
  title: string
  /** A line under the heading. */
  description?: ReactNode
  children: ReactNode
  /** Actions pinned under the content. */
  footer?: ReactNode
  /** Accessible name of the close button. Defaults to "Close" and the title. */
  closeLabel?: string
  /** Preferred panel width, capped to the viewport. CSS length or pixels. */
  width?: string | number
  className?: string
}
