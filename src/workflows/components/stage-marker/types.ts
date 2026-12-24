import type { StageStatus } from '../types'

export type StageMarkerProps = {
  className?: string
  /** The stage's state. */
  status: StageStatus
  /** Width and height in pixels. Defaults to 18. */
  size?: number
}
