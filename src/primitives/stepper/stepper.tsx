import { CheckIcon, TriangleAlertIcon } from '../icons'
import { BandStepper } from './band-stepper'
import type { StepperProps, StepperStatus, StepperStep } from './types'

const marker = {
  complete: 'bg-brand-solid text-on-brand-solid',
  current: 'border-2 border-brand-solid bg-panel-solid text-ink-strong ring-4 ring-tint/10',
  upcoming: 'border border-rail bg-panel-solid text-ink-soft',
  // A failed step keeps its position's weight (ring if in view) but reads red.
  error: 'border-2 border-danger bg-panel-solid text-danger-fg ring-4 ring-danger/15',
} satisfies Record<StepperStatus | 'error', string>

function Marker({
  status,
  number,
  error,
}: {
  status: StepperStatus
  number: number
  error?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-ui-compact font-bold tabular-nums ${marker[error ? 'error' : status]}`}
    >
      {error ? (
        <TriangleAlertIcon width={14} height={14} strokeWidth={2.4} />
      ) : status === 'complete' ? (
        <CheckIcon width={14} height={14} strokeWidth={2.4} />
      ) : (
        number
      )}
    </span>
  )
}

// A line joins one marker to the next: from 4px under this one to 4px short of
// the next. `left-3.25` is the middle of the 28px marker less half the line.
const joiner = (done: boolean) =>
  `lg:after:absolute lg:after:top-8 lg:after:bottom-1 lg:after:left-3.25 lg:after:w-0.5 lg:after:rounded-full lg:group-last/step:after:hidden ${
    done ? 'lg:after:bg-brand-solid' : 'lg:after:bg-line'
  }`

/**
 * The steps of a flow, in order. It only shows where the flow is; the host owns
 * the position. Give it `onSelect` and the steps become buttons, so people can
 * go back to a finished step or jump ahead where the host allows it.
 *
 * Below `sm` only the current step keeps its label, so four steps still fit.
 */
export function Stepper({
  steps,
  current,
  completed = current,
  orientation = 'vertical',
  onSelect,
  canSelect = (index) => index !== current,
  label = 'Steps',
  errorLabel = 'Needs attention',
  className = '',
}: StepperProps) {
  const items = steps.map((step, index) => {
    const {
      label: text,
      summary,
      error = false,
      complete = index < completed,
    }: StepperStep = typeof step === 'string' ? { label: step } : step
    const status: StepperStatus = index === current ? 'current' : complete ? 'complete' : 'upcoming'
    const pick = onSelect && canSelect(index) ? () => onSelect(index) : undefined
    return { text, summary, status, error, pick }
  })
  if (orientation === 'band') {
    return <BandStepper items={items} label={label} errorLabel={errorLabel} className={className} />
  }
  const rail = orientation === 'vertical'
  return (
    <ol
      aria-label={label}
      className={`flex w-full ${rail ? 'lg:w-52 lg:flex-col' : ''} ${className}`}
    >
      {items.map(({ text, summary, status, error, pick }, index) => {
        // The strip: equal cells under a 2px edge, the current one lifted to the
        // card's colour in brand. The rail turns the strip's boxing off from `lg`.
        // `sm:min-h-17.5` is the height of a cell that carries a summary, so the strip does not
        // grow when the first step finishes. Whole pixels throughout (20 + 2 + 16 for the words),
        // so what sits under the strip lands on a pixel and edges stay sharp.
        const cell = `flex w-full min-w-0 items-center gap-3 border-t-2 px-4 py-3.5 sm:min-h-17.5 max-sm:justify-center max-sm:px-1.5 max-sm:py-2 ${
          status === 'current' ? 'border-t-brand-solid bg-panel-solid' : 'border-t-transparent'
        } ${rail ? `lg:relative lg:min-h-0 lg:items-start lg:gap-3.5 lg:border-0 lg:bg-transparent lg:p-0 lg:pb-6 lg:group-last/step:pb-0 ${joiner(status === 'complete')}` : ''}`
        const body = (
          <>
            <Marker status={status} number={index + 1} error={error} />
            <span
              className={`min-w-0 text-left lg:pt-0.5 ${status === 'current' ? '' : 'max-sm:sr-only'}`}
            >
              <span
                className={`block truncate text-ui leading-5 ${error ? 'font-bold text-danger-fg' : status === 'upcoming' ? 'font-semibold text-ink-soft' : 'font-bold text-ink-strong'}`}
              >
                {text}
                {status === 'complete' && <span className="sr-only">, completed</span>}
                {error && <span className="sr-only">, {errorLabel}</span>}
              </span>
              {error ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 block truncate text-xs leading-4 text-danger-fg"
                >
                  {errorLabel}
                </span>
              ) : (
                summary &&
                status === 'complete' && (
                  <span className="mt-0.5 block truncate text-xs leading-4 text-ink-soft">
                    {summary}
                  </span>
                )
              )}
            </span>
          </>
        )
        return (
          <li
            key={`${index}-${text}`}
            aria-current={status === 'current' ? 'step' : undefined}
            className={`group/step flex min-w-0 not-first:border-l not-first:border-line ${
              status === 'current' ? 'max-sm:flex-[2_1_0%]' : ''
            } flex-1 ${rail ? 'lg:flex-none lg:not-first:border-0' : ''}`}
          >
            {pick ? (
              <button
                type="button"
                onClick={pick}
                className={`${cell} cursor-pointer hover:bg-tint/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring)`}
              >
                {body}
              </button>
            ) : (
              <div className={cell}>{body}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
