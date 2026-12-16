import type { Message } from './types'

/** The question the answer at `index` replies to: the nearest one before it. */
export function questionBefore(messages: Message[], index: number): Message | undefined {
  for (let i = index - 1; i >= 0; i--) {
    if (messages[i].role === 'user') return messages[i]
  }
  return undefined
}
