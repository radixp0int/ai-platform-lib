import type { ReactNode } from 'react'

export type ThreadHeaderProps = {
  className?: string
  /** The chat's title. */
  title: ReactNode
  /** A line about it: when it started, what it asks over. */
  meta?: ReactNode
  /** The thread's actions. Use Button's `inverse` variant on the band. */
  actions?: ReactNode
}
