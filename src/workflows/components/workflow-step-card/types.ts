import type { ReactNode } from 'react'
import type { WorkflowStepSpec } from '../workflow-spec'

export type WorkflowStepCardProps = {
  /** The step as the workflow defines it. */
  step: WorkflowStepSpec
  /**
   * The title of the step an input comes from, given its id. An input whose
   * source is not found says the id instead.
   */
  titleOf?: (stepId: string) => string | undefined
  /**
   * `card` (default) is one step in a list of them. `panel` is the step picked
   * on a diagram: what it does on the left, what it needs and produces beside it.
   */
  layout?: 'card' | 'panel'
  /** The stage the step belongs to, shown beside its kind in a panel. */
  stage?: string
  /** Buttons under a panel's facts: "Edit this step", "See it in a run". */
  actions?: ReactNode
  className?: string
}
