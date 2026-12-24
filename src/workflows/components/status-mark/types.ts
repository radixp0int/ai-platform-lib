import type { StepStatus } from '../types'
import type { ZoomTier } from '../zoom'

export type StatusMarkProps = {
  className?: string
  /** The step's state. */
  status: StepStatus
  /** Words beside the mark, at the detail tier. */
  text?: string
  /** The canvas's zoom level: below `detail`, the mark is drawn alone. */
  tier?: ZoomTier
}
