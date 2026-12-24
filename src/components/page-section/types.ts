import type { ReactNode } from 'react'

export type PageSectionProps = {
  className?: string
  /** The section's id, for links that scroll to it. */
  id: string
  /** The section's heading. */
  title: string
  /** A line under the title. */
  description?: ReactNode
  /** A glyph in a tile before the title. */
  icon?: ReactNode
  /** Controls at the end of the heading. */
  actions?: ReactNode
  /** A tinted band with hairlines, to set a section apart from its neighbours. */
  banded?: boolean
  children: ReactNode
  /** Classes for the content column. Default a centred column up to 1180px. */
  columnClassName?: string
}
