import { useEffect, useState } from 'react'
import { useUiSize } from '../../../lib/uiSize'
import type { PendingLineProps, PendingLineStep } from './types'

/** How long the turn stays silent before anything is said, so a quick reply never flashes it. */
const APPEAR_AFTER_MS = 200

const DEFAULT_STEPS: PendingLineStep[] = [
  { text: 'Working on it…' },
  { after: 5, text: 'Still working on it…' },
  { after: 10, text: 'This is taking longer than usual…' },
]

/** The steps a `label` stands for, in the order they take over. */
function stepsFor(label: PendingLineProps['label']): PendingLineStep[] {
  if (label === null || label === false || label === '') return []
  if (label === undefined) return DEFAULT_STEPS
  const steps = typeof label === 'string' ? [{ text: label }] : label
  // Stable, so two steps with the same `after` keep the order they were given.
  return [...steps].sort((a, b) => (a.after ?? 0) - (b.after ?? 0))
}

/**
 * The words under the orb between "sent" and the first thing back — a reply's
 * first event can take ten seconds, and the orb alone does not say anything.
 *
 * It is drawn as the reasoning toggle will be (same type, same padding, the
 * chevron's place held empty), so when reasoning starts the toggle takes over
 * where the words stood and nothing moves. The line's own space is held from
 * the first moment for the same reason; only the words wait.
 */
export function PendingLine({ className = '', label }: PendingLineProps) {
  const compact = useUiSize() === 'compact'
  const steps = stepsFor(label)
  // The timings, not the list, decide when to schedule: a host passing a fresh
  // array each render must not restart the clock.
  const timings = steps.map((s) => s.after ?? 0).join(',')

  const [shown, setShown] = useState(false)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const start = Date.now()
    const at = (ms: number, run: () => void) =>
      setTimeout(run, Math.max(0, ms - (Date.now() - start)))
    const timers = [at(APPEAR_AFTER_MS, () => setShown(true))]
    timings.split(',').forEach((after, i) => {
      if (i > 0) timers.push(at(Number(after) * 1000, () => setStage(i)))
    })
    return () => timers.forEach(clearTimeout)
  }, [timings])

  if (steps.length === 0) return null
  const { text } = steps[Math.min(stage, steps.length - 1)]

  return (
    <div className={`mb-3 ${className}`}>
      {/* A status region that exists from the start, with the words arriving
          in it: that is what reads out reliably, and a reply quick enough to
          beat the delay never says anything. */}
      <p
        role="status"
        className={`px-1.5 py-1 font-medium ${compact ? 'min-h-6 text-xs' : 'min-h-[27.5px] text-ui-sm'}`}
      >
        {shown && (
          <span className="flex items-center gap-1.5 animate-fade-up">
            <span aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="ui-shimmer-text">{text}</span>
          </span>
        )}
      </p>
    </div>
  )
}
