import { useMemo } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { ScrollToBottomButton } from '../../../primitives/scroll-to-bottom-button'
import { createCannedResponder } from '../../engine/chatEngine'
import { useChat } from '../../engine/useChat'
import { cannedTurns, queue, suggestions, typeaheadPool } from '../../fixtures/chat'
import { ChatMessage } from '../chat-message'
import { QueuedComposer } from './queued-composer'
import { useFollowedThread } from './use-followed-thread'

const meta = {
  title: 'Chat/Components/QueuedComposer',
  component: QueuedComposer,
  tags: ['autodocs'],
  args: {
    busy: false,
    queue: [],
    held: false,
    onSubmit: fn(),
    onStop: fn(),
    onSendNow: fn(),
    onSendQueuedNow: fn(),
    onEditQueued: fn(),
    onMoveQueued: fn(),
    onRemoveQueued: fn(),
    onHold: fn(),
    onResume: fn(),
    onClearQueue: fn(),
    chain: { state: null, start: fn(), add: fn(), run: fn(), cancel: fn() },
    suggestions,
    typeaheadPool,
  },
  argTypes: {
    chain: { control: false },
    opening: { control: false },
    suggestions: { control: false },
    typeaheadPool: { control: false },
  },
  render: (args) => (
    <div className="mx-auto max-w-3xl pt-72">
      <QueuedComposer {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'The composer with its send queue parked on top, wired to each other, for a host that draws its own chat surface. `Conversation` and the widget’s panel are built on it. `useFollowedThread` keeps the thread at its bottom edge and brings what the reader sends into view; **In a thread** shows the two together.',
      },
    },
  },
} satisfies Meta<typeof QueuedComposer>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

/** Mid-answer, with questions waiting in the dock. */
export const Queued: Story = { args: { busy: true, queue } }

/** A paused queue: nothing sends until the reader resumes it. */
export const Held: Story = { args: { queue, held: true } }

/** `features.queue: 'simple'`: the Up next strip. Click a message to edit it in the box. */
export const SimpleQueue: Story = { args: { busy: true, queue, features: { queue: 'simple' } } }

/** Simple, after Stop: nothing sends until Send them. */
export const SimpleStopped: Story = {
  args: { busy: true, queue, held: true, features: { queue: 'simple' } },
}

/** `opening`, for the page before the first message: undocked, with no queue,
 *  chains or sparkle menu. */
export const BeforeTheFirstMessage: Story = { args: { opening: {} } }

/** `features.queue` off: mid-answer the box only offers Stop, and the draft waits. */
export const QueueSwitchedOff: Story = { args: { busy: true, features: { queue: false } } }

/** A host's own surface: `useChat` holds the state, `useFollowedThread` the scrolling. */
function Thread() {
  // A responder must be stable across renders, or useChat rebuilds its stream.
  const responder = useMemo(() => createCannedResponder(cannedTurns), [])
  const chat = useChat(responder)
  const { containerRef, contentRef, atBottom, scrollToBottom, controls } = useFollowedThread({
    busy: chat.busy,
    queue: chat.queue,
    held: chat.held,
    onSubmit: chat.send,
    onStop: chat.stop,
    onSendNow: chat.sendNow,
    onSendQueuedNow: chat.sendQueuedNow,
    onEditQueued: chat.editQueued,
    onEditingQueued: chat.setEditingQueued,
    onMoveQueued: chat.moveQueued,
    onRemoveQueued: chat.removeQueued,
    onHold: chat.hold,
    onResume: chat.resume,
    onClearQueue: chat.clearQueue,
    chain: chat.chain,
    suggestions,
    typeaheadPool,
  })
  return (
    <div className="mx-auto flex h-[640px] max-w-xl flex-col px-5">
      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} data-thread className="h-full overflow-y-auto py-4">
          <div ref={contentRef} className="flex flex-col gap-5">
            {chat.messages.length === 0 && (
              <p className="text-center text-ui-small text-ink-soft">
                Ask something, queue another question while it answers, then scroll up and send.
              </p>
            )}
            {chat.messages.map((m) => (
              <ChatMessage key={m.id} message={m} busy={chat.busy} onRetry={chat.retry} />
            ))}
          </div>
        </div>
        <ScrollToBottomButton
          visible={!atBottom}
          onClick={() => scrollToBottom({ smooth: true })}
        />
      </div>
      <div className="pb-4">
        <QueuedComposer {...controls} />
      </div>
    </div>
  )
}

export const InAThread: Story = { render: () => <Thread /> }
