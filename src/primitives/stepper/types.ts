/** `complete` is the old word for `done` and goes after one release. The stepper no longer uses it. */
export type StepperStatus = 'done' | 'current' | 'upcoming' | 'complete'

export type StepperStep = {
  label: string
  /** A line under a finished step, such as what was chosen there. */
  summary?: string
  /** Overrides whether this step reads as finished, which `completed` otherwise decides by position. */
  complete?: boolean
  /** Marks the step red, for one that failed: its bar in a `band`, its marker and name elsewhere. */
  error?: boolean
}

export type StepperProps = {
  /** Step labels in order. Use an object to add a summary. */
  steps: readonly (string | StepperStep)[]
  /** Index of the step in view. Outside the list, no step is marked. */
  current: number
  /** Steps before this index read as finished. Defaults to `current`. */
  completed?: number
  /**
   * `horizontal` is a strip of equal cells, for the top edge of a card. `vertical`
   * is a rail of numbered markers from `lg` up and falls back to the strip below.
   * `band` is a row of progress bars with the step name under each, for the foot of a
   * dark `PageBand`: green once finished, white for the one in view, red when it
   * failed. Below `sm` it shrinks to the bars and one line.
   */
  orientation?: 'horizontal' | 'vertical' | 'band'
  /** Makes steps buttons. Called with the index of the step that was picked. */
  onSelect?: (index: number) => void
  /** Which steps can be picked when `onSelect` is set. Defaults to all but the current one. */
  canSelect?: (index: number) => boolean
  /** Accessible name of the list of steps. */
  label?: string
  /** The words under a step marked `error`, and what a screen reader hears after its name. */
  errorLabel?: string
  className?: string
}
