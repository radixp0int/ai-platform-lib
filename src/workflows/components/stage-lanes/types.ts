import type { Lane } from '../../engine/types'
import type { StageSeed } from '../index'

export type StageLanesProps = {
  className?: string
  /** The stages, in order. */
  stages: StageSeed[]
  /** Where each stage's column sits, by stage id. */
  lanes: Record<string, Lane>
  /** Where the columns start, in canvas units. */
  top: number
  /** Where they end. */
  bottom: number
  /** The stage being looked at, if any. */
  selectedStageId: string | null
  /** Called with the id of a pressed stage heading. */
  onSelectStage: (id: string) => void
  /** Stages drawn folded. Their header shrinks to a marker and a name. */
  foldedStageIds?: readonly string[]
  /** Supplying this puts a fold control on every lane header. */
  onToggleFold?: (id: string) => void
}
