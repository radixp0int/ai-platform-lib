import { useEffect, useRef, useState } from 'react'
import type { Message } from '../../engine/types'
import { withoutCitations } from '../chat-message/citation-text'
import type { ChatMessageProps } from '../chat-message'
import { spokenText } from './spoken-text'

/** How long the words stay in the page: long enough to be read out, then gone, so
 *  someone reading down the page doesn't meet the reply twice. */
const HOLD_MS = 7000

const replied = ({ text, stopped }: { text: string; stopped: boolean }) =>
  stopped ? 'Reply stopped' : text ? `Reply: ${text}` : 'Reply ready'

/**
 * Says a reply to a screen reader once it has finished arriving. Saying it as it
 * streams would start over at every token.
 *
 * Only a reply that was seen arriving is said, so opening a past conversation is
 * quiet. A failed turn is left to its own alert.
 */
export function ReplyAnnouncer({
  messages,
  label = replied,
}: {
  messages: Message[]
  label?: NonNullable<ChatMessageProps['messageLabels']>['replyAnnouncement']
}) {
  const arriving = useRef(new Set<number>())
  const [said, setSaid] = useState('')

  useEffect(() => {
    for (const message of messages) {
      if (message.role !== 'assistant') continue
      if (message.streaming) {
        arriving.current.add(message.id)
      } else if (arriving.current.delete(message.id) && !message.error) {
        const text = spokenText(withoutCitations(message.content, message.sources ?? []))
        setSaid(label({ text, stopped: !!message.stopped }))
      }
    }
  }, [messages, label])

  useEffect(() => {
    if (!said) return
    const timer = setTimeout(() => setSaid(''), HOLD_MS)
    return () => clearTimeout(timer)
  }, [said])

  // Not role="status": the pending line is the thread's status, and this is only speech.
  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true" data-reply-announcer>
      {said}
    </div>
  )
}
