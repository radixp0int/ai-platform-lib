import type { ReactNode } from 'react'
import type { ErrorDetailsLabels } from '../status-screen'

export type LoadErrorProps = {
  /** What could not be loaded. */
  title: ReactNode
  /** What failed, and what carries on regardless. */
  children: ReactNode
  /** Given, a retry button shows and calls this. */
  onRetry?: () => void
  /** Default "Try again". */
  retryLabel?: string
  /** A way back to somewhere that works. */
  back?: { label: string; href: string }
  /**
   * `panel`, the default, is a part of a page that failed. `page` takes the whole content area:
   * a page heading, larger buttons, and `details`.
   */
  variant?: 'panel' | 'page'
  /**
   * The old name of `variant`.
   * @deprecated Renamed to `variant`. Goes after one release.
   */
  size?: 'panel' | 'page'
  /** The raw error, folded away with a button that copies it. Drawn at `variant="page"`. */
  details?: string
  /** Wording of the raw-error disclosure. */
  detailsLabels?: Partial<ErrorDetailsLabels>
  /** The card's frame and padding, which each page draws its own way. */
  className?: string
}
