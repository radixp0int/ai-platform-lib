import type { RunDetail } from '../../engine/wireProtocol'
import type { StepSeed } from '../index'

export type NextIfApprovedProps = {
  /** The steps that would run next. */
  steps: StepSeed<RunDetail>[]
}
