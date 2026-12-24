import type { StepKind, StepStatus } from '../types'

export type TraceStatusIconProps = {
  /** The step's state. */
  status: StepStatus
  /** Pixels. Defaults to 20. */
  size?: number
  /**
   * The status in words, for someone who cannot see the glyph. Leave it out
   * when the word is written beside the icon.
   */
  label?: string
  className?: string
}

export type TraceKindTagProps = {
  /** The kind of step to name. */
  kind: StepKind
  className?: string
}
