import type { ReactNode } from 'react'

export type GridCardProps = {
  /**
   * The card's heading. Leave it out under a page heading that already says it,
   * and give `label`; a `DataGrid` then leads with its count.
   */
  title?: ReactNode
  /** A line under the title: "14 connected, 1 failing". Drawn only with a title. */
  line?: ReactNode
  /** The region's name when there is no `title`. */
  label?: string
  /** The heading's id, or the card's without a `title`, when something needs to point at it. */
  id?: string
  /** The grid, or whatever the card holds. */
  children: ReactNode
  className?: string
}
