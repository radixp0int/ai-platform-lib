import { useEffect, useRef } from 'react'
import { ProgressLine } from '../../primitives/progress-line'
import { ErrorDetails } from './error-details'
import type { StatusScreenProps } from './types'

/**
 * The one thing a page has to say when it has nothing else to show: something failed, something is
 * under way, or the reader has been signed out. It fills the room it is given and centres a title,
 * a message and what can be done next.
 *
 * It draws no bar and no page around itself. Put it under the host's top bar, or in the space where
 * the content that failed would have been.
 */
export function StatusScreen({
  title,
  children,
  announce,
  progress,
  actions,
  framed = false,
  stacked = framed,
  details,
  detailsLabels,
  footer,
  focusTitle = false,
  className = '',
  ...rest
}: StatusScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (focusTitle) heading.current?.focus({ preventScroll: true })
  }, [focusTitle])

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 pt-10 pb-18 text-center ${className}`}
      {...rest}
    >
      <div
        className={
          framed
            ? 'flex w-full max-w-105 flex-col items-center gap-4 rounded-dialog border border-line bg-panel-solid p-8 shadow-xl shadow-(color:--shadow-menu)'
            : 'flex w-full max-w-120 flex-col items-center gap-5'
        }
      >
        <div role={announce} className="flex flex-col items-center gap-2">
          <h1
            ref={heading}
            tabIndex={focusTitle ? -1 : undefined}
            className="text-page-heading leading-tight font-extrabold text-ink-strong outline-none"
          >
            {title}
          </h1>
          {children && <div className="text-body text-ink-soft">{children}</div>}
        </div>

        {progress && <ProgressLine label={progress} className="h-1 w-50 rounded-full bg-tint/10" />}

        {actions && (
          <div
            className={
              stacked
                ? 'flex w-full flex-col items-center gap-3'
                : 'flex flex-wrap items-center justify-center gap-3'
            }
          >
            {actions}
          </div>
        )}

        {details && <ErrorDetails text={details} labels={detailsLabels} />}
      </div>

      {footer && <div className="text-ui text-ink-soft">{footer}</div>}
    </div>
  )
}
