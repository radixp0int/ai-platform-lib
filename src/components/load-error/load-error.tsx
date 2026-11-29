import { Button, ButtonLink } from '../../primitives/button'
import { EmptyState } from '../../primitives/empty-state'
import type { LoadErrorProps } from './types'

/** Something that couldn't be fetched: try again, or go back. */
export function LoadError({
  title,
  children,
  onRetry,
  retryLabel = 'Try again',
  back,
  className = 'px-8 py-14',
}: LoadErrorProps) {
  return (
    <EmptyState className={`flex flex-col items-center gap-3 text-center ${className}`}>
      <h2 className="text-base font-bold text-ink-strong">{title}</h2>
      <p className="max-w-md text-[13px] leading-relaxed text-ink-soft">{children}</p>
      <div className="flex gap-2">
        <Button variant="primary" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
        {back && (
          <ButtonLink variant="secondary" size="sm" href={back.href}>
            {back.label}
          </ButtonLink>
        )}
      </div>
    </EmptyState>
  )
}
