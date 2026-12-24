import { Button, ButtonLink } from '../../primitives/button'
import { EmptyState } from '../../primitives/empty-state'
import { RefreshIcon } from '../../primitives/icons'
import { StatusScreen } from '../status-screen'
import type { LoadErrorProps } from './types'

/** Something that couldn't be fetched: try again, or go back. */
export function LoadError({
  title,
  children,
  onRetry,
  retryLabel = 'Try again',
  back,
  variant,
  size,
  details,
  detailsLabels,
  className,
}: LoadErrorProps) {
  if ((variant ?? size) === 'page') {
    return (
      <StatusScreen
        announce="alert"
        title={title}
        details={details}
        detailsLabels={detailsLabels}
        className={className}
        actions={
          <>
            <Button
              variant="primary"
              size="lg"
              icon={<RefreshIcon width={15} height={15} />}
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
            {back && (
              <ButtonLink variant="secondary" size="lg" href={back.href}>
                {back.label}
              </ButtonLink>
            )}
          </>
        }
      >
        {children}
      </StatusScreen>
    )
  }

  return (
    <EmptyState
      className={`flex flex-col items-center gap-3 text-center ${className ?? 'px-8 py-14'}`}
    >
      <h2 className="text-base font-bold text-ink-strong">{title}</h2>
      <p className="max-w-md text-ui-sm leading-relaxed text-ink-soft">{children}</p>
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
