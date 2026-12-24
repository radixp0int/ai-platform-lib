import type { ResolvedIO } from '../../engine/io'
import type { Decision, RunDetail } from '../../engine/wireProtocol'
import type { StepSeed, StepStatus } from '../index'

export type StepInspectorProps = {
  className?: string
  /** The step shown, or `null` for none. */
  step: StepSeed<RunDetail> | null
  /** Its state now. */
  status: StepStatus | undefined
  /** The step's inputs and outputs, resolved against the run. Omit for none. */
  io?: ResolvedIO | null
  /** Which buttons this gate allows. Empty hides the footer entirely. */
  decisions: Decision[]
  /** A decision is in flight — the server hasn't answered yet. */
  busy: boolean
  /** Closes the panel. */
  onClose: () => void
  /** Opens the same step as a full-width page. Omitted when there is no step. */
  onExpand: () => void
  /** Called with the picked decision and the note, if any. */
  onDecide: (decision: Decision, note?: string) => void
  /** Answers that need a note before they are taken: `['changes']`, say. */
  noteRequiredFor?: Decision[]
}
