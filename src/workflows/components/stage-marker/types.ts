import type { StageStatus } from '../types'

export type StageMarkerProps = {
  /** The stage's state. */
  status: StageStatus
  /** Width and height in pixels. Defaults to 18. */
  size?: number
}
