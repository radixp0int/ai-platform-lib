import type { DialogHTMLAttributes, ReactNode, RefObject } from 'react'

export type ModalSize = 'sm' | 'md' | 'lg'
export type ModalIconTone = 'brand' | 'neutral' | 'success' | 'warning' | 'danger'

export type ModalProps = Omit<
  DialogHTMLAttributes<HTMLDialogElement>,
  'open' | 'title' | 'onCancel' | 'onClose' | 'children'
> & {
  /** Whether the dialog is showing, controlled. */
  open: boolean
  /** Called with `false` when the reader dismisses the dialog. */
  onOpenChange: (open: boolean) => void
  /** The heading, which also names the dialog. */
  title: ReactNode
  /** A line under the heading, read as the dialog's description. */
  description?: ReactNode
  children?: ReactNode
  /** Actions rendered in a separated footer. Compose them from `Button`. */
  footer?: ReactNode
  /** Width of the dialog. Defaults to `md`. */
  size?: ModalSize
  /** Optional identity or status glyph shown beside the heading. */
  icon?: ReactNode
  /** Colour of the glyph. Defaults to `brand`. */
  iconTone?: ModalIconTone
  /** The × at the top. Defaults to `true`. */
  showCloseButton?: boolean
  /** Accessible name of the ×. Defaults to "Close dialog". */
  closeLabel?: string
  /** Adds an expand/restore control beside close. Expanded dialogs occupy 80% of the viewport. */
  expandable?: boolean
  /** Accessible name of the expand button. */
  expandLabel?: string
  /** Accessible name of that button once expanded. */
  restoreLabel?: string
  /** Whether a click outside closes it. Defaults to `true`. */
  dismissOnBackdrop?: boolean
  /** Whether Escape closes it. Defaults to `true`. */
  dismissOnEscape?: boolean
  /** Optional element to focus after the dialog enters the top layer. */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Styles the opaque dialog surface without changing the top-layer wrapper. */
  contentClassName?: string
}
