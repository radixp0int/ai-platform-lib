import type { ReactNode } from 'react'

export type LoadErrorProps = {
  /** What could not be loaded. */
  title: ReactNode
  /** What failed, and what carries on regardless. */
  children: ReactNode
  onRetry?: () => void
  /** Default "Try again". */
  retryLabel?: string
  /** A way back to somewhere that works. */
  back?: { label: string; href: string }
  /** The card's frame and padding, which each page draws its own way. */
  className?: string
}
