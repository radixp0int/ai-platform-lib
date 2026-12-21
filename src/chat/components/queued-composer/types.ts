import type {
  ChainControls,
  ChatInputOptions,
  ComposerFeatures,
  QueueMove,
  QueuedMessage,
  Suggestion,
} from '../../engine/types'
import type { ComposerProps } from '../composer'

/**
 * What a chat surface hands its composer and the queue above it: where the
 * turn and the queue stand, and what can be done to them. `useChat` holds all
 * of that state, under shorter names (`send`, `stop`, `hold`).
 */
export type QueueControls = {
  /** An answer is running: the composer offers Stop, and new messages queue. */
  busy: boolean
  /** Messages written but not yet run — the dock above the composer. */
  queue: QueuedMessage[]
  /** The queue is paused: nothing dispatches until the reader resumes it. */
  held: boolean
  /** A message to run now, or to queue while an answer is running. */
  onSubmit: (text: string, options?: ChatInputOptions) => void
  /** Stop the running answer. */
  onStop: () => void
  /** A message that interrupts the running answer and runs at once. */
  onSendNow: (text: string, options?: ChatInputOptions) => void
  /** Redirect the running answer when the host supports live steering. */
  onSteer?: ComposerProps['onSteer']
  /** Run a queued message now, interrupting whatever is in flight. */
  onSendQueuedNow: (id: number) => void
  /** Rewrite a queued message. Empty text removes it, unless it has files. */
  onEditQueued: (id: number, text: string) => void
  /** A queued message was opened in the editor (its id) or closed (null).
   *  `useChat` returns this as `setEditingQueued`. Given, a reply that ends
   *  while the next message is being edited waits for Save or Cancel; left
   *  out, the saved text is sent, as before. */
  onEditingQueued?: (id: number | null) => void
  /** Reorder a queued message. */
  onMoveQueued: (id: number, to: QueueMove) => void
  /** Drop a queued message. */
  onRemoveQueued: (id: number) => void
  /** Pause the queue. */
  onHold: () => void
  /** Carry on with a paused queue. */
  onResume: () => void
  /** Drop every queued message. */
  onClearQueue: () => void
  /** The chain being built or run, and its controls. */
  chain: ChainControls
  /** Composer features switched on for this viewer. */
  features?: ComposerFeatures
  /** Today's suggested questions (the composer's sparkle menu), and more for
   *  suggest-as-you-type to match. */
  suggestions?: Suggestion[]
  /** More questions suggest-as-you-type may match, after today's list. */
  typeaheadPool?: Suggestion[]
}

export type QueuedComposerProps = QueueControls &
  Pick<
    ComposerProps,
    'typeaheadStorageKey' | 'tools' | 'labels' | 'suggestionsLabels' | 'disabled'
  > & {
    /**
     * Given, the composer stands alone on the page before the first message:
     * undocked, with these, and without the queue, chains or the sparkle menu,
     * which arrive once the chat has begun. Pass `{}` for none of the extras.
     */
    opening?: Pick<ComposerProps, 'ghostPrompt' | 'leading' | 'onDraftChange'>
  }
