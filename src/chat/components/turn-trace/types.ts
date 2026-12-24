import type { ReactNode } from 'react'
import type { TurnTrace } from '../../engine/types'

/**
 * The words in a turn's trace. The ones that take a time are given it already
 * written, in seconds: `4.2s`.
 */
export type TurnTraceLabels = {
  /** The panel's headline for a turn that answered. */
  answered: (time: string) => ReactNode
  /** … for a turn the reader stopped. */
  stoppedAfter: (time: string) => ReactNode
  /** … for a turn that failed. */
  failedAfter: (time: string) => ReactNode
  /** The handle's text for a turn that hit a problem and still answered. */
  recovered: (time: string) => ReactNode
  /** Under the headline of a turn that recovered. */
  recoveredNote: ReactNode
  /** In the panel's detail line, given the count already formatted: `1,204`. */
  tokens: (count: string) => string
  /** The verdict on a turn that produced no answer. */
  couldNotAnswer: ReactNode
  /** The button that runs a failed turn again. */
  retry: ReactNode
}

export type TurnTraceHandleProps = {
  className?: string
  /** What the turn did. */
  trace: TurnTrace
  /** Whether the panel is showing. */
  open: boolean
  /** Opens or closes the panel. */
  onToggle: () => void
  /** Any you leave out keep the library wording. */
  labels?: Partial<TurnTraceLabels>
}

export type TurnTracePanelProps = {
  className?: string
  /** What the turn did. */
  trace: TurnTrace
  /** Whether it is showing. */
  open: boolean
  /** Any you leave out keep the library wording. */
  labels?: Partial<TurnTraceLabels>
}

export type TurnTraceFailureProps = {
  className?: string
  /** Why the turn produced nothing, in the responder's own words. */
  reason: string
  /** What the turn managed before it died. Absent or empty when it never
   *  started, in which case no timeline is drawn. */
  trace?: TurnTrace
  /** When provided, the failure offers a Retry that re-runs the turn. */
  onRetry?: () => void
  /** Held while another turn is in flight, so Retry can't jump the send queue. */
  busy?: boolean
  /** Any you leave out keep the library wording. */
  labels?: Partial<TurnTraceLabels>
}
