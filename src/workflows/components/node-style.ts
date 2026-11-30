// How a step is drawn wherever the workflow is drawn small: the canvas nodes,
// their folded form and the blueprint.
import type { StepStatus } from './types'

/* Fill means the step has happened or is happening; an outline means it has
   not. Orange stays reserved for a step that is waiting on a person. */
export const STEP_BAR: Record<StepStatus, string> = {
  done: 'bg-accent',
  approved: 'bg-accent',
  running: 'bg-brand-solid ring-2 ring-accent/30',
  waiting: 'bg-notify ring-2 ring-notify/25',
  failed: 'bg-danger-solid',
  changes: 'bg-ink-soft',
  queued: 'border border-dashed border-ink-soft/70 bg-panel-solid',
  skipped: 'border border-dashed border-ink-soft/45 bg-panel-solid',
}

/** The dot an edge meets on a node. */
export const HANDLE_STYLE = {
  width: 8,
  height: 8,
  background: 'var(--panel-solid)',
  border: '1.5px solid color-mix(in srgb, var(--ink-soft) 55%, transparent)',
}
