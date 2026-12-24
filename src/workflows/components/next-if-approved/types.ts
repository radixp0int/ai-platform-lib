import type { RunDetail } from '../../engine/wireProtocol'
import type { StepSeed } from '../index'

export type NextIfApprovedProps = {
  className?: string
  /** The steps that would run next. */
  steps: StepSeed<RunDetail>[]
}
