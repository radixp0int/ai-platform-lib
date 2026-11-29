import type {
  ChainControls,
  ComposerFeatures,
  QueueMove,
  QueuedMessage,
  Suggestion,
} from '../../../engine/types'
import type { ComposerProps } from '../types'

/**
 * What a chat surface hands its composer and the queue above it: where the
 * turn and the queue stand, and what can be done to them.
 */
export type QueueControls = {
  busy: boolean
  /** Messages written but not yet run — the dock above the composer. */
  queue: QueuedMessage[]
  held: boolean
  onSubmit: (text: string) => void
  onStop: () => void
  onSendNow: (text: string) => void
  onSendQueuedNow: (id: number) => void
  onEditQueued: (id: number, text: string) => void
  onMoveQueued: (id: number, to: QueueMove) => void
  onRemoveQueued: (id: number) => void
  onHold: () => void
  onResume: () => void
  onClearQueue: () => void
  /** The chain being built or run, and its controls. */
  chain: ChainControls
  /** Composer features switched on for this viewer. */
  features?: ComposerFeatures
  /** Today's suggested questions (the composer's sparkle menu), and more for
   *  suggest-as-you-type to match. */
  suggestions?: Suggestion[]
  typeaheadPool?: Suggestion[]
}

export type QueuedComposerProps = QueueControls & {
  /** Persists the suggest-as-you-type switch; each surface keeps its own. */
  typeaheadStorageKey: string
  /**
   * Given, the composer stands alone on the page before the first message:
   * undocked, with these, and without the queue, chains or the sparkle menu,
   * which arrive once the chat has begun.
   */
  opening?: Pick<ComposerProps, 'ghostPrompt' | 'leading' | 'onDraftChange'>
}
