import type { ResolvedIO } from '../../engine/io'
import type { Decision, RunDetail } from '../../engine/wireProtocol'
import type { StepSeed, StepStatus } from '../index'

export type StepDetailProps = {
  className?: string
  /** The step shown. */
  step: StepSeed<RunDetail>
  /** Its state now. */
  status: StepStatus | undefined
  /** The step's inputs and outputs, resolved against the run. Omit for none. */
  io?: ResolvedIO | null
  /** What the breadcrumb goes back to. */
  runTitle: string
  /** What runs after this one, nearest first. Only drawn on an open gate. */
  next: StepSeed<RunDetail>[]
  /** The answers on offer at a gate. */
  decisions: Decision[]
  /** A decision is in flight. */
  busy: boolean
  /** Goes back to the canvas. */
  onClose: () => void
  /** Called with the picked decision and the note, if any. */
  onDecide: (decision: Decision, note?: string) => void
}
