import type { ReactNode } from 'react'

export type PanelProps = {
  /** Heading of the panel. */
  title: string
  /** Accessible name of the close button. */
  closeLabel?: string
  className?: string
  /** Called when the close button is pressed. */
  onClose: () => void
  /** Controls placed before the close button. Navigation, not content actions. */
  actions?: ReactNode
  children: ReactNode
}
