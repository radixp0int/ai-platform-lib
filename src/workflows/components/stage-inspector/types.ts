import type { RunDetail } from '../../engine/index'
import type { StageSeed, StatusMap, StepSeed } from '../index'

export type StageInspectorProps = {
  className?: string
  /** The stage shown. */
  stage: StageSeed
  /** Only this stage's steps, in graph order. */
  steps: StepSeed<RunDetail>[]
  /** Each step's state, by step id. */
  statuses: StatusMap
  /** The step shown as selected. */
  selectedStepId: string | null
  /** Called with the picked step's id. */
  onSelectStep: (id: string) => void
  /** Closes the panel. */
  onClose: () => void
}
