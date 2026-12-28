import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual'
import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
  type RefObject,
} from 'react'
import { citedSources } from '../../engine/citations'
import { questionBefore } from '../../engine/thread'
import type { Message } from '../../engine/types'
import { ChatMessage, type ChatMessageProps } from '../chat-message'

/** A thread longer than this only keeps the messages near the screen in the page. */
export const VIRTUALIZE_AFTER = 40

/** A guess at a message's height, used until it has been measured. */
const ESTIMATED_HEIGHT = 160

/** How many of the newest messages stay in the page however far up the reader is. */
const ALWAYS_MOUNTED = 2

/** Further down than any thread goes: the browser stops at the bottom. */
const END = 1e9

/** How to reach a message that may not be in the page. */
export type MessageListHandle = {
  /** Where a message starts in the scroller, in px. Undefined for a short thread. */
  offsetOf: (id: number) => number | undefined
  /** Scrolls a message to the top. False for a short thread, which scrolls itself. */
  jumpTo: (id: number) => boolean
}

type MessageListProps = Omit<
  ChatMessageProps,
  'message' | 'question' | 'onFollowup' | 'awaiting' | 'showSourceTip' | 'className'
> & {
  messages: Message[]
  /** The element that scrolls the thread. */
  scrollRef: RefObject<HTMLElement | null>
  /** Space between messages, in px. */
  gap: number
  onFollowup?: ChatMessageProps['onFollowup']
  handleRef?: Ref<MessageListHandle>
}

/**
 * A message that has not changed is not drawn again while another one streams.
 * A turn with a host surface is always redrawn: what the host draws there can
 * change without any of these props changing.
 */
const Row = memo(ChatMessage, (before, after) => {
  if (after.message.surfaceReferences?.length) return false
  const keys = Object.keys(after) as (keyof ChatMessageProps)[]
  return (
    keys.length === Object.keys(before).length &&
    keys.every((key) => Object.is(before[key], after[key]))
  )
})

/** The same function on every render, calling whichever one was given last. */
function useStable<Args extends unknown[]>(
  given: ((...args: Args) => void) | undefined,
): ((...args: Args) => void) | undefined {
  const latest = useRef(given)
  useLayoutEffect(() => {
    latest.current = given
  })
  const stable = useCallback((...args: Args) => latest.current?.(...args), [])
  return given ? stable : undefined
}

/**
 * The messages of a thread. A long one is virtualized: what is far from the
 * screen is left out of the page and its height held open, so a new token costs
 * the same however long the conversation is.
 *
 * A message the reader has clicked or focused stays in the page, so an opened
 * trace or a searched code block is as they left it when they scroll back.
 */
export function MessageList({
  messages,
  scrollRef,
  gap,
  handleRef,
  renderAssistantSurface,
  onFollowup,
  onRetry,
  onRegenerate,
  onFeedback,
  onVoteChange,
  onRestoreScope,
  busy,
  ...shared
}: MessageListProps) {
  const virtual = messages.length > VIRTUALIZE_AFTER
  const listRef = useRef<HTMLDivElement>(null)
  // Null until mounted, so that the first reading always draws once more: only
  // then can the virtualizer find the scroller, whose ref is set after ours.
  const [measuredMargin, setScrollMargin] = useState<number | null>(null)
  const scrollMargin = measuredMargin ?? 0
  const [touched, setTouched] = useState<ReadonlySet<number>>(() => new Set())
  const touch = (id: number) => setTouched((ids) => (ids.has(id) ? ids : new Set(ids).add(id)))

  const rangeExtractor = useCallback(
    (range: Range) => {
      const indexes = new Set(defaultRangeExtractor(range))
      messages.forEach((m, i) => {
        if (i >= messages.length - ALWAYS_MOUNTED || touched.has(m.id)) indexes.add(i)
      })
      return [...indexes].sort((a, b) => a - b)
    },
    [messages, touched],
  )

  const virtualizer = useVirtualizer({
    enabled: virtual,
    count: messages.length,
    getScrollElement: () => scrollRef.current,
    getItemKey: (index) => messages[index].id,
    estimateSize: () => ESTIMATED_HEIGHT,
    gap,
    overscan: 4,
    scrollMargin,
    scrollPaddingStart: 12,
    rangeExtractor,
    // Attaching writes this position to the scroller. A thread that is opening
    // has no scroller to read yet and opens at its newest message; one that
    // grows past the limit stays where the reader has it.
    initialOffset: () => scrollRef.current?.scrollTop ?? END,
    initialRect: { width: 0, height: typeof window === 'undefined' ? 0 : window.innerHeight },
  })

  // The list does not start at the top of the scroller, which has padding. Read
  // after mounting, when the scroller's ref is sure to be set.
  useEffect(() => {
    const list = listRef.current
    const scroller = scrollRef.current
    if (!virtual || !list || !scroller) return
    setScrollMargin(
      list.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop,
    )
  }, [virtual, scrollRef])

  useImperativeHandle(handleRef, () => {
    const indexOf = (id: number) => (virtual ? messages.findIndex((m) => m.id === id) : -1)
    return {
      offsetOf: (id) => virtualizer.measurementsCache[indexOf(id)]?.start,
      jumpTo: (id) => {
        const index = indexOf(id)
        if (index < 0) return false
        virtualizer.scrollToIndex(index, { align: 'start' })
        return true
      },
    }
  }, [messages, virtual, virtualizer])

  const handlers = {
    onRetry: useStable(onRetry),
    onRegenerate: useStable(onRegenerate),
    onFeedback: useStable(onFeedback),
    onVoteChange: useStable(onVoteChange),
    onRestoreScope: useStable(onRestoreScope),
  }
  const follow = useStable(onFollowup)

  // Only the newest turn offers follow-ups, so branches don't stack up the thread.
  const lastId = messages[messages.length - 1]?.id
  // The discoverability tip belongs on the first answer that actually has
  // something to click — not every cited message, or it'd pile up.
  const firstCitedId = messages.find((m) => citedSources(m.sources).length > 0)?.id

  const rows = virtual
    ? virtualizer.getVirtualItems()
    : messages.map((_, index) => ({ index, start: 0, end: 0 }))
  const height = virtual ? virtualizer.getTotalSize() : 0

  return (
    // The browser's own scroll anchoring would fight the virtualizer's.
    // `transition-none`, here and on each row: under reduced motion every element
    // gets a 0.01ms transition, which holds a new margin or padding back a frame,
    // and the scroll position is worked out from them at once.
    <div
      ref={listRef}
      className={`flex flex-col transition-none ${virtual ? '[overflow-anchor:none]' : ''}`}
      style={
        virtual && rows.length
          ? { paddingBottom: Math.max(0, height - (rows.at(-1)!.end - scrollMargin)) }
          : virtual
            ? { height }
            : undefined
      }
    >
      {rows.map(({ index, start }, position) => {
        const m = messages[index]
        const previousEnd = position ? rows[position - 1].end : scrollMargin
        const last = m.id === lastId
        return (
          <div
            key={m.id}
            data-index={index}
            ref={virtual ? virtualizer.measureElement : undefined}
            // An older message coming back into view should not fade in again.
            className={
              virtual && index < messages.length - ALWAYS_MOUNTED
                ? 'transition-none *:animate-none'
                : 'transition-none'
            }
            style={{ marginTop: virtual ? start - previousEnd : position ? gap : 0 }}
            onPointerDownCapture={virtual ? () => touch(m.id) : undefined}
            onFocusCapture={virtual ? () => touch(m.id) : undefined}
          >
            <Row
              {...shared}
              {...handlers}
              message={m}
              renderAssistantSurface={
                m.surfaceReferences?.length ? renderAssistantSurface : undefined
              }
              question={questionBefore(messages, index)?.content}
              onFollowup={last ? follow : undefined}
              busy={busy}
              awaiting={busy && last}
              showSourceTip={m.id === firstCitedId}
            />
          </div>
        )
      })}
    </div>
  )
}
