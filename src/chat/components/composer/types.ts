import type { ReactNode } from 'react'
import type {
  ChainControls,
  ChatInputOptions,
  ReplySendAction,
  Suggestion,
} from '../../engine/types'
import type { SuggestionsLabels } from '../suggestions'
import type { GhostPrompt } from './use-ghost-prompt'

/** What the empty box says. */
export type ComposerLabels = {
  /** The box at rest. Not shown while the assistant types a suggestion into it. */
  placeholder: string
  /** The box while Enter adds to the queue. */
  queuePlaceholder: string
  /** The box while the microphone is held. */
  listeningPlaceholder: string
}

export type ComposerProps = {
  className?: string
  /** `true` at the foot of a thread; `false` standing alone before the first message. */
  docked: boolean
  /** Holds sending; a draft can still be typed. */
  disabled?: boolean
  /** A response is streaming: the send button becomes a stop button. With
   *  `queueing` on, Enter follows the configured action and Cmd/Ctrl+Enter stops and sends. */
  streaming?: boolean
  /** Stops the running answer. */
  onStop?: () => void
  /** Send or queue a message. Without `onSendNow`, the legacy `steer` flag
   *  requests Stop and send. */
  onSubmit: (text: string, opts?: ChatInputOptions & { steer?: boolean }) => void
  /** Stop the active reply and send a new message. */
  onSendNow?: (text: string, options?: ChatInputOptions) => void
  /** Redirect the active reply. Return false to keep the draft available. */
  onSteer?: (text: string, options?: ChatInputOptions) => boolean
  /** Up arrow on an empty draft — hands focus to the queue dock, when there
   *  is one. Omitted, the key does nothing. */
  onArrowUp?: () => void
  /** Accept a draft while an answer runs. Off, the draft waits for the answer to finish. */
  queueing?: boolean
  /** The action on the button and plain Enter while a reply runs. Defaults to queue. */
  replySendAction?: ReplySendAction
  /** Actions the reader cannot choose while a reply runs. */
  disabledReplySendActions?: readonly ReplySendAction[]
  /** The chain controls. Given, the Queue button appears; building a queue,
   *  Enter adds a step. Omitted, there are no chains. */
  chain?: ChainControls
  /** Today's suggested questions. Given, the sparkle drop-up and suggest-as-
   *  you-type appear; omitted or empty, neither does. */
  suggestions?: Suggestion[]
  /** More questions suggest-as-you-type may match, after today's list. */
  typeaheadPool?: Suggestion[]
  /** Persists the suggest-as-you-type switch. Scope it per surface and
   *  viewer; omitted, the choice lasts for this session only. */
  typeaheadStorageKey?: string
  /** Called with the draft on every change, so the queue dock can show where
   *  it will land. Omitted, nothing watches the draft. */
  onDraftChange?: (text: string) => void
  /**
   * Put text in the box from outside: a queued message pulled back to be
   * edited. Give a new `id` each time (a counter); the text goes in when the id
   * changes. An empty box takes it as is, and one with a draft keeps the draft
   * and adds the text on a new line, so nothing typed is lost.
   */
  insert?: { id: number; text: string; attachments?: ChatInputOptions['attachments'] }
  /**
   * The assistant typing a suggested question into the empty box, from
   * `useGhostPrompt`. Shown in place of the placeholder while the draft is
   * empty; once the whole question is there, Tab or → puts it in the draft.
   * Omitted, the box shows its usual placeholder.
   */
  ghostPrompt?: Pick<GhostPrompt, 'text' | 'full' | 'accept'>
  /** Drawn at the start of the text line — the assistant's mark, beside the
   *  question it is typing. */
  leading?: ReactNode
  /** Controls of your own in the row under the box, after the paperclip: a
   *  `SourcePicker`, say. */
  tools?: ReactNode
  /** What the empty box says: `{ placeholder, queuePlaceholder,
   *  listeningPlaceholder }`. Any you leave out keep the library wording:
   *  `Ask anything…` and the others. */
  labels?: Partial<ComposerLabels>
  /** The words around the suggested questions the box offers: its sparkle menu
   *  and suggest-as-you-type. */
  suggestionsLabels?: Partial<SuggestionsLabels>
}
