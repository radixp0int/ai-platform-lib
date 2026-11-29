import type { ReactNode } from 'react'
import { Button, ButtonLink } from '../../primitives/button'
import { EmptyState } from '../../primitives/empty-state'

/** A workflow or a run that couldn't be fetched: try again, or go back. */
export function LoadFailed({
  title,
  children,
  onRetry,
  listHref,
  className,
}: {
  title: string
  /** What failed, and what carries on regardless. */
  children: ReactNode
  onRetry?: () => void
  listHref: string
  /** The card's frame and padding; each page draws its own. */
  className: string
}) {
  return (
    <EmptyState className={`flex flex-col items-center gap-3 text-center ${className}`}>
      <h2 className="text-base font-bold text-ink-strong">{title}</h2>
      <p className="max-w-md text-[13px] leading-relaxed text-ink-soft">{children}</p>
      <div className="flex gap-2">
        <Button variant="primary" size="sm" onClick={onRetry}>
          Try again
        </Button>
        <ButtonLink variant="secondary" size="sm" href={listHref}>
          Back to Workflows
        </ButtonLink>
      </div>
    </EmptyState>
  )
}
