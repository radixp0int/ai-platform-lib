import type { ReactNode } from 'react'

export type GridCardProps = {
  /** The card's heading. */
  title: ReactNode
  /** A line under the title: "14 connected, 1 failing". */
  line?: ReactNode
  /** The heading's id, when something else needs to point at it. */
  id?: string
  /** The grid, or whatever the card holds. */
  children: ReactNode
  className?: string
}
