import { STORAGE_PREFIX } from './storage-prefix'

/**
 * How the send queue looks and what it lets a reader do, once queueing is on.
 *
 *  - `advanced`: the full dock. Edit in place, drag to reorder, send one now,
 *    pause, clear all, and chains.
 *  - `simple`: an Up next strip. Queue a message, remove it, click it to edit
 *    it. Stop holds the queue and says so. No reordering, pause or chains.
 *
 * A host sets the style it wants as `features.queue` (`'simple'`, `'advanced'`
 * or `false` for no queue); `true` is `'advanced'`. A viewer who may choose
 * picks one in Settings.
 */
export type QueueStyle = 'simple' | 'advanced'

/** The message queue styles with their labels and hints, for a picker. */
export const QUEUE_STYLES: {
  value: QueueStyle
  label: string
  hint: string
}[] = [
  {
    value: 'advanced',
    label: 'Advanced',
    hint: 'Edit, reorder, send one now, pause, clear all, and chain questions.',
  },
  {
    value: 'simple',
    label: 'Simple',
    hint: 'A short list of what is up next. Remove a message or click it to edit.',
  },
]

/** Where the style is kept. Scope it per viewer in a real app. */
export const QUEUE_STYLE_KEY = `${STORAGE_PREFIX}-queue-style`
