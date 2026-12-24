import type { Decision } from '../../engine/wireProtocol'

export type DecisionFormProps = {
  className?: string
  id: string
  /** Which buttons this gate allows. */
  decisions: Decision[]
  /** A decision is in flight — the server hasn't answered yet. */
  busy: boolean
  /** Called with the picked decision and the note, if any. */
  onDecide: (decision: Decision, note?: string) => void
  /**
   * Answers that need a note: pressing one with the note empty says so instead
   * of answering. `['changes']`, say, so the agent knows what to change.
   */
  noteRequiredFor?: Decision[]
}
