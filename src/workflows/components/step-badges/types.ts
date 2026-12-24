import type { RunDetail } from '../../engine/wireProtocol'
import type { StepSeed, StepStatus } from '../index'

export type StepBadgesProps = {
  className?: string
  /** The step to describe. */
  step: StepSeed<RunDetail>
  /** Its state now. */
  status: StepStatus | undefined
}
