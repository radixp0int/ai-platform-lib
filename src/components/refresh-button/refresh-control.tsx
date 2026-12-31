import type { Ref } from 'react'
import { Button, type ButtonSize } from '../../primitives/button'
import { CheckIcon, RefreshIcon, XIcon } from '../../primitives/icons'
import type { RefreshPhase } from './useRefresh'

const BOX: Record<ButtonSize, string> = { xs: 'w-7', sm: 'w-8', md: 'w-9', lg: 'w-11' }

/**
 * The square button as drawn: an arrow that turns while busy, then a tick or a
 * red cross. The box and the name never change. The work is the caller's, so
 * `DataGrid` can watch it; everyone else uses `RefreshButton`.
 */
export function RefreshControl({
  phase,
  busy,
  label,
  refreshingLabel,
  refreshedLabel,
  onClick,
  size,
  className = '',
  buttonRef,
}: {
  buttonRef?: Ref<HTMLButtonElement>
  phase: RefreshPhase
  /** Fetching, whether this button asked or not. */
  busy: boolean
  label: string
  refreshingLabel: string
  refreshedLabel: string
  onClick: () => void
  size: ButtonSize
  className?: string
}) {
  const turning = busy || phase === 'busy'
  return (
    <>
      <Button
        ref={buttonRef}
        size={size}
        aria-label={label}
        title={label}
        // Not `disabled`: that drops focus from the button the person just pressed.
        aria-disabled={turning || undefined}
        onClick={turning ? undefined : onClick}
        data-phase={turning ? 'busy' : phase}
        className={`${BOX[size]} !px-0 ${className}`}
        icon={
          turning ? (
            <RefreshIcon
              width={16}
              height={16}
              className="animate-spin motion-reduce:animate-none"
            />
          ) : phase === 'done' ? (
            <CheckIcon width={16} height={16} className="text-success-fg" />
          ) : phase === 'failed' ? (
            <XIcon width={16} height={16} className="text-danger-fg" />
          ) : (
            <RefreshIcon width={16} height={16} />
          )
        }
      />
      {/* Only a refresh that was asked for is announced, not a fetch behind the scenes.
      A failure is said by whoever reports it: the toast, or the host's handler. */}
      <span role="status" className="sr-only">
        {phase === 'busy' ? refreshingLabel : phase === 'done' ? refreshedLabel : ''}
      </span>
    </>
  )
}
