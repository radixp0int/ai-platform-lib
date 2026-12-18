import type { ReactNode } from 'react'
export type SideDialogProps = {
  /** Dialog ID for a trigger's `aria-controls`. */
  id?: string
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  closeLabel?: string
  /** Preferred panel width, capped to the viewport. CSS length or pixels. */
  width?: string | number
  className?: string
}
