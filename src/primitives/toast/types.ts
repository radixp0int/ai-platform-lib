import type { ReactNode } from 'react'

export type ToastProps = {
  /** What just happened, in a line. Empty hides the toast. */
  children?: ReactNode
  /** One thing to do about it, such as Undo. Shown only while there is a message. */
  action?: { label: string; onClick: () => void }
  /**
   * `corner` is a quiet card at the bottom right of the window. `bottom` is a
   * solid bar centred at the foot of the nearest positioned ancestor, for a
   * message about the list or panel it sits in.
   */
  placement?: 'corner' | 'bottom'
}
