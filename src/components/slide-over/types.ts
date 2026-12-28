import type { ReactNode } from 'react'
export type SlideOverProps = {
  /** Whether the panel is in, controlled. */
  open: boolean
  /** Called with `false` on a press of the scrim or Escape. */
  onOpenChange?: (open: boolean) => void
  /** Accessible name of the panel. */
  label: string
  children: ReactNode
  /** Fill the containing shell, or the viewport for a mobile panel. */
  position?: 'absolute' | 'fixed'
  /** The host may retain the scrim from an existing surface. */
  scrimClassName?: string
  /** A shadow on the panel's edge. Defaults to `true`. */
  shadow?: boolean
  /** The edge it slides from. Defaults to `left`. */
  side?: 'left' | 'right'
  className?: string
}
