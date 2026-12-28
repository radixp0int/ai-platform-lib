import { render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Message } from '../../engine/types'
import { MessageList, VIRTUALIZE_AFTER } from './message-list'

const drawn = vi.hoisted(() => [] as number[])
vi.mock('../chat-message', async (importOriginal) => {
  const real = await importOriginal<typeof import('../chat-message')>()
  return {
    ...real,
    ChatMessage: (props: Parameters<typeof real.ChatMessage>[0]) => {
      drawn.push(props.message.id)
      return <real.ChatMessage {...props} />
    },
  }
})

// jsdom lays nothing out: give the scroller and every message a height.
beforeEach(() => {
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600)
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100)
})
afterEach(() => vi.restoreAllMocks())

const thread = (count: number): Message[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    role: i % 2 ? 'assistant' : 'user',
    content: `message ${i + 1}`,
  }))

function Thread({ messages, onRetry }: { messages: Message[]; onRetry?: (id: number) => void }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  return (
    <div ref={scrollRef} data-scroller="true">
      <MessageList messages={messages} scrollRef={scrollRef} gap={28} onRetry={onRetry} />
    </div>
  )
}

const mounted = (container: HTMLElement) => container.querySelectorAll('[data-message-id]').length

describe('MessageList', () => {
  it('keeps a short thread whole', () => {
    const { container } = render(<Thread messages={thread(VIRTUALIZE_AFTER)} />)
    expect(mounted(container)).toBe(VIRTUALIZE_AFTER)
  })

  it('keeps only part of a long thread in the page, the newest messages included', () => {
    const { container } = render(<Thread messages={thread(1000)} />)
    expect(mounted(container)).toBeGreaterThan(1)
    expect(mounted(container)).toBeLessThan(40)
    expect(screen.getByText('message 1000')).toBeInTheDocument()
    expect(screen.queryByText('message 500')).not.toBeInTheDocument()
  })

  it('draws only the message that changed, even with new callbacks each render', () => {
    const messages = thread(10)
    const { rerender } = render(<Thread messages={messages} onRetry={() => {}} />)
    drawn.length = 0
    const streamed = messages.map((m) => (m.id === 10 ? { ...m, content: 'more' } : m))
    rerender(<Thread messages={streamed} onRetry={() => {}} />)
    expect(drawn).toEqual([10])
  })

  it('does not rebuild a mounted message when the thread grows past the limit', () => {
    const messages = thread(VIRTUALIZE_AFTER + 1)
    const { container, rerender } = render(
      <Thread messages={messages.slice(0, VIRTUALIZE_AFTER)} />,
    )
    const newest = () => container.querySelector(`[data-message-id="${VIRTUALIZE_AFTER}"]`)
    const before = newest()
    rerender(<Thread messages={messages} />)
    expect(newest()).toBe(before)
  })
})
