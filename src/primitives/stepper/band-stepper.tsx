import { CheckIcon, TriangleAlertIcon } from '../icons'
import type { StepperStatus } from './types'

export type BandStepperItem = {
  text: string
  summary?: string
  status: StepperStatus
  error?: boolean
  /** Set when the step can be picked; it then draws as a button. */
  pick?: () => void
}

type Look = StepperStatus | 'error'

// Green says finished and red says failed; the step in view is plain white, so it
// stands out from both, and what is still to come is a dim rule.
const bar = {
  complete: 'bg-on-brand-success',
  current: 'bg-white',
  upcoming: 'bg-white/20',
  error: 'bg-on-brand-danger',
} satisfies Record<Look, string>

const eyebrow = {
  complete: 'text-on-brand-success',
  current: 'text-brand-200',
  upcoming: 'text-brand-200/70',
  error: 'text-on-brand-danger',
} satisfies Record<Look, string>

const name = {
  complete: 'font-semibold text-white',
  current: 'font-extrabold text-white',
  upcoming: 'font-semibold text-white/70',
  error: 'font-extrabold text-white',
} satisfies Record<Look, string>

/**
 * The steps as a row of bars across the foot of a dark band: the bar shows how far
 * along each step is, and under it sit "Step n", the name, and what was chosen once
 * the step is finished. Every line has a fixed height, so the band does not grow
 * when the first step finishes. Below `sm` only the bars stay, with one line saying
 * which step this is; the names remain for a screen reader.
 */
export function BandStepper({
  items,
  label,
  errorLabel,
  className = '',
}: {
  items: readonly BandStepperItem[]
  label: string
  errorLabel: string
  className?: string
}) {
  const current = items.findIndex((item) => item.status === 'current')
  return (
    <div className={className}>
      <ol aria-label={label} className="grid grid-flow-col auto-cols-fr gap-3.5 max-sm:gap-1.5">
        {items.map(({ text, summary, status, error, pick }, index) => {
          const look: Look = error ? 'error' : status
          const body = (
            <>
              <span aria-hidden="true" className={`block h-1 rounded-full ${bar[look]}`} />
              <span className="block max-sm:sr-only">
                <span
                  className={`mt-2.5 flex items-center gap-1.5 text-xs leading-4 font-bold tracking-wider uppercase ${eyebrow[look]}`}
                >
                  Step {index + 1}
                  {error ? (
                    <TriangleAlertIcon
                      aria-hidden="true"
                      width={14}
                      height={14}
                      strokeWidth={2.4}
                    />
                  ) : (
                    status === 'complete' && (
                      <CheckIcon aria-hidden="true" width={14} height={14} strokeWidth={2.6} />
                    )
                  )}
                </span>
                <span
                  className={`mt-0.5 block truncate text-body leading-6 group-hover/pick:underline group-hover/pick:underline-offset-4 ${name[look]}`}
                >
                  {text}
                  {status === 'complete' && <span className="sr-only">, completed</span>}
                  {error && <span className="sr-only">, {errorLabel}</span>}
                </span>
                <span
                  aria-hidden={error || undefined}
                  className={`mt-0.5 block min-h-4.5 truncate text-ui-compact leading-4.5 ${error ? 'font-semibold text-on-brand-danger' : 'text-brand-100'}`}
                >
                  {error ? errorLabel : status === 'complete' ? summary : ''}
                </span>
              </span>
            </>
          )
          return (
            <li
              key={`${index}-${text}`}
              aria-current={status === 'current' ? 'step' : undefined}
              className="min-w-0"
            >
              {pick ? (
                // Under `sm` the bar is only 4px high, so the button pads out to a 44px target.
                <button
                  type="button"
                  onClick={pick}
                  className="group/pick block w-full min-w-0 cursor-pointer rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-sm:-my-5 max-sm:py-5"
                >
                  {body}
                </button>
              ) : (
                <div>{body}</div>
              )}
            </li>
          )
        })}
      </ol>
      {current >= 0 && (
        <p aria-hidden="true" className="mt-2.5 text-ui-compact text-brand-100 sm:hidden">
          <b className="font-extrabold text-white">
            Step {current + 1} of {items.length}
          </b>
          {' · '}
          {items[current].text}
        </p>
      )}
    </div>
  )
}
