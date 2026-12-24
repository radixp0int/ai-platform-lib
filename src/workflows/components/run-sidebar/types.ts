import type { RunHeader, VariantInfo } from '../../engine/wireProtocol'
import type { StageSeed } from '../index'
import type { RecentRun } from '../recent-runs'
import type { NeedsItem } from './run-sidebar'

export type RunSidebarProps = {
  className?: string
  /** The run's title and facts. */
  header: RunHeader
  /** The stages, in order. */
  stages: StageSeed[]
  /** What a person has to decide now. */
  needs: NeedsItem[]
  /** The stage being looked at, if any. */
  selectedStageId: string | null
  /** Called with the picked stage's id. */
  onSelectStage: (id: string) => void
  /** Empty when there is nothing to switch between — the hard-coded route. */
  variants: VariantInfo[]
  /** The variant shown. */
  variantId: string
  /** Called with the picked variant's id. */
  onVariantChange?: (id: string) => void
  /** Called with the id of a step to open. */
  onSelectStep?: (id: string) => void
  /**
   * The old name of `onVariantChange`.
   * @deprecated Renamed to `onVariantChange`. Goes after one release.
   */
  onVariant?: (id: string) => void
  /**
   * The old name of `onSelectStep`.
   * @deprecated Renamed to `onSelectStep`. Goes after one release.
   */
  onOpenStep?: (id: string) => void
  /** The step being looked at, if any — mirrors `selectedStageId` above. */
  selectedStepId: string | null
  /** Puts the panel away. */
  onCollapse: () => void
  /**
   * Stages the canvas is drawing folded. Supplying `onToggleFold` puts an eye on
   * every stage row: open means the stage is drawn in full.
   */
  foldedStageIds?: readonly string[]
  /** Given, each stage row folds or unfolds it on the canvas. */
  onToggleFold?: (id: string) => void
  /**
   * Other runs to switch to. Supplying this splits the panel into two tabs,
   * Stages and Recent, so neither list has to be cut short for the other.
   */
  recent?: RecentRun[]
  /** Which of `recent` is the run on screen. */
  activeId?: string | null
  /**
   * The old name of `activeId`.
   * @deprecated Renamed to `activeId`. Goes after one release.
   */
  activeRecentId?: string | null
  /** Called with the id of a picked recent run. */
  onOpenRecent?: (id: string) => void
}
