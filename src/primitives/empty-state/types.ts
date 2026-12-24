import type { HTMLAttributes, ReactNode } from 'react'
export type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
  /** The headline: what is empty. */
  title?: ReactNode
  /** Why it is empty, or what to do next. */
  body?: ReactNode
  /** Classes on the headline. */
  titleClassName?: string
  /** Classes on the body text. */
  bodyClassName?: string
}
