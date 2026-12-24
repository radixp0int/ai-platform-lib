import type { WorkflowStageSpec } from '../workflow-spec'

/** How far the live run has got: the steps it finished, and the one it is on. */
export type DiagramProgress = { done: string[]; current?: string }

export type WorkflowDiagramProps = {
  /** The workflow's stages, in order. */
  stages: WorkflowStageSpec[]
  /** The picture's accessible name: "How every run is built: 5 stages and 12 steps". */
  label: string
  /** The step shown as selected. */
  selectedId?: string
  /** Called with the picked step's id. */
  onSelect: (stepId: string) => void
  /** Draws the live run over the shape. Leave it out for the definition alone. */
  progress?: DiagramProgress
  className?: string
}
