import type { RunDetail } from '../../engine/wireProtocol'
import type { StepSeed } from '../index'

export type StepDetailsProps = {
  className?: string
  /** The step whose facts are listed. */
  step: StepSeed<RunDetail>
}
