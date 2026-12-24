import type { QueueStyle } from '../../../lib/settings/queue-style'
import type { ChainControls, QueueMove, QueuedMessage } from '../../engine/types'

export type QueueDockProps = {
  /** Messages written but not yet run, in the order they will run. */
  items: QueuedMessage[]
  /** The queue is paused: nothing dispatches until the reader resumes it. */
  held: boolean
  /** A turn is running, so item one is what happens when it finishes. */
  busy: boolean
  /** What is being typed in the composer. Given and not empty, a ghost row at
   *  the end of the list shows where it will land. */
  draft?: string
  /** Run this message now, interrupting whatever is in flight. */
  onSendNow: (id: number) => void
  /** Rewrite a queued message. Empty text removes it, unless it has files. */
  onEdit: (id: number, text: string) => void
  /** A message was opened in the editor (its id) or closed (null). Given, the
   *  queue waits for an open edit of the next message instead of sending the
   *  text it had before the reader started typing. */
  onEditing?: (id: number | null) => void
  /** Moves a queued message within the queue. */
  onMove: (id: number, to: QueueMove) => void
  /** Takes a message out of the queue. */
  onRemove: (id: number) => void
  /** Simple only: the reader clicked a message, so put its text back in the
   *  composer (and take it out of the queue). Given, it replaces the in-place
   *  editor. */
  onPull?: (id: number) => void
  /** Stops the queue from sending on its own. */
  onHold: () => void
  /** Lets it send again. */
  onResume: () => void
  /** Empties the queue. */
  onClear: () => void
  /** The chain being built or run. Building, the dock shows even when empty —
   *  it is where the questions go — and offers Run in place of Pause. */
  chain?: ChainControls
  /**
   * `'advanced'` (the default) is the full dock. `'simple'` is the Up next
   * strip: queue, remove, click a message to edit it, and after Stop only Clear
   * or Send them. It has no reordering, pause, minimize, send now, draft
   * preview or chains, so leave `chain` out with it.
   */
  queueStyle?: QueueStyle
}

/** Lets the composer hand focus to the queue (Up arrow on an empty draft). */
export type QueueDockHandle = {
  focusLast: () => void
}

export type QueueRowProps = {
  className?: string
  /** The queued message. */
  item: QueuedMessage
  /** Its place in the queue, from 0. */
  index: number
  /** How many are queued. */
  total: number
  /** First in line: the one the running turn hands off to. */
  next: boolean
  /** The queue is not sending. */
  held: boolean
  /** An answer is running. */
  busy: boolean
  /** Part of a queue still being built: nothing runs until it is started. */
  planning?: boolean
  /** The simple strip: no send now, drag handle or menu, and a remove button on
   *  every row, the first included. */
  simple?: boolean
  /** Compact density shows no inline actions — everything is in the menu. */
  compact: boolean
  /** Folded dock: one line, no controls but the menu. */
  minimized: boolean
  /** Stops the running answer and sends this message. */
  onSendNow: (id: number) => void
  /** Saves new text for the message. */
  onEdit: (id: number, text: string) => void
  /** Called with the id when an editor opens, and `null` when it closes. */
  onEditing?: (id: number | null) => void
  /** Moves a queued message within the queue. */
  onMove: (id: number, to: QueueMove) => void
  /** Takes the message out of the queue. */
  onRemove: (id: number) => void
  /** Simple only: click a message to take it back into the composer. Given,
   *  it replaces the in-place editor. */
  onPull?: (id: number) => void
  /** Move focus to the row above or below — arrow keys walk the queue. */
  onFocusSibling: (from: number, delta: -1 | 1) => void
  /** Hands the dock each row's element, so it can move focus. */
  registerRef: (id: number, el: HTMLLIElement | null) => void
}

export type QueueToggleProps = {
  className?: string
  /** For a small panel. */
  compact: boolean
  /** A chain is being built. */
  pressed: boolean
  /** Starts or leaves building a chain. */
  onClick: () => void
}
