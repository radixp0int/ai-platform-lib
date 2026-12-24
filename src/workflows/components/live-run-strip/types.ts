import type { StageStatus } from '../types'

export type LiveRunStripProps = {
  className?: string
  /** What the run is about: "Harbor Street Supply Co.". */
  subject: string
  /** Where it stands, in words under the stage bar. */
  line: string
  /** One entry per stage, in order. */
  segments: StageStatus[]
  /** What the bar says to someone who cannot see it: "Stage 3 of 4". */
  stageLabel: string
  /** The run is waiting on the reader: the strip turns amber and offers Review. */
  needsYou?: boolean
  /** Where Review goes, shown when the run needs the reader. */
  reviewHref?: string
  /** Where "Run details" goes. */
  detailsHref: string
  /** Where "Open live run" goes. */
  liveHref: string
}
