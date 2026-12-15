import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { messages, scope, tools } from '../../fixtures/chat'
import { CitationsProvider } from '../../engine/citations'
import { LibraryIcon } from '../../../primitives/icons'
import { ChatMessage } from './chat-message'

const onCite = fn()

const meta = {
  title: 'Chat/Components/ChatMessage',
  component: ChatMessage,
  tags: ['autodocs'],
  args: {
    message: messages.answer,
    onFollowup: fn(),
    onRetry: fn(),
    // Press regenerate and the answer's id shows in the Actions panel.
    onRegenerate: fn(),
    // Press a thumb and the payload shows in the Actions panel.
    onFeedback: fn(),
    question: messages.question.content,
    busy: false,
    showActions: true,
  },
  argTypes: { message: { control: 'object' }, quote: { control: 'object' } },
  decorators: [
    // Citation chips open the host's reference frame through context; here
    // they land in the Actions panel instead.
    (Story) => (
      <CitationsProvider value={onCite}>
        <div className="mx-auto max-w-3xl">{Story()}</div>
      </CitationsProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'One turn. Composes the thinking block, tool chips, markdown body, source strip, trace handle and action row. Every state below is a different `Message` — the component has no state of its own worth mocking.',
      },
    },
  },
} satisfies Meta<typeof ChatMessage>

export default meta
type Story = StoryObj<typeof meta>

export const Question: Story = { args: { message: messages.question } }

/** Reasoning, a tool call, citations, a table, follow-ups and the trace handle. */
export const Answer: Story = {}

/** Reasoning still running; nothing in the body yet. */
export const Thinking: Story = { args: { message: messages.thinking, onFollowup: undefined } }

/** Mid-stream: the caret is on, follow-ups and actions wait for `done`. */
export const Streaming: Story = { args: { message: messages.streaming, busy: true } }

/** A tool failed but the answer arrived — the trace says “recovered”, nothing to act on. */
export const Recovered: Story = { args: { message: messages.recovered } }

/** The reader pressed Stop; the partial answer stays. */
export const Stopped: Story = { args: { message: messages.stopped, onFollowup: undefined } }

/** No answer at all: frayed rail, verdict and Retry. */
export const Failed: Story = { args: { message: messages.failed, onFollowup: undefined } }

export const FailedWhileBusy: Story = {
  name: 'Failed (retry held while busy)',
  args: { message: messages.failed, onFollowup: undefined, busy: true },
}

/** A question recorded under a filter scope. Pass `scopeChips` to compare against now. */
export const AskedOverScope: Story = {
  args: { message: messages.scopedQuestion, scopeChips: scope.chips },
}

/** The scope has changed since — the strip says so and offers Restore. */
export const AskedOverChanged: Story = {
  args: {
    message: messages.scopedQuestion,
    scopeChips: scope.chips.slice(0, 2),
    onRestoreScope: fn(),
  },
}

/** The one-time “citations open the source” tip. Dismissal persists in localStorage. */
export const WithSourceTip: Story = { args: { showSourceTip: true } }

/** The label above the source pills is a prop object: text and an icon of the host's own. */
export const CustomSourcesLabel: Story = {
  args: { sourcesLabel: { text: 'References:', icon: <LibraryIcon width={14} height={14} /> } },
}

/** `sourcesLabel.bold` and `sourcesLabel.size`: bold, and larger than the default. */
export const LargeBoldSourcesLabel: Story = {
  args: { sourcesLabel: { bold: true, size: 'lg' } },
}

/** `thinkingLabels`: the words on the reasoning toggle, here for a finished answer. */
export const CustomThinkingWording: Story = {
  args: { thinkingLabels: { thought: (seconds: number) => `Worked for ${seconds}s` } },
}

/**
 * The turn has started and nothing has come back, which on a slow first event can be ten
 * seconds. After 200 ms the line says it is working on it, then something new at 5 s and 10 s.
 * Reload the story to see it from the start.
 */
export const WaitingForFirstEvent: Story = {
  args: {
    message: { id: 3, role: 'assistant', content: '', thinking: '', thinkingActive: true },
    onFollowup: undefined,
  },
}

/** `pendingLabel`: a string for the same words throughout, or `{ after, text }` steps for more. */
export const CustomPendingWording: Story = {
  args: {
    ...WaitingForFirstEvent.args,
    pendingLabel: [{ text: 'Checking your sources…' }, { after: 4, text: 'Still checking…' }],
  },
}

/** `pendingLabel={null}`: nothing is said, and only the orb shows. */
export const NoPendingWording: Story = {
  args: { ...WaitingForFirstEvent.args, pendingLabel: null },
}

/** `sourcesLabel: {}`: the label is off unless asked for, and an empty object asks for the words "Citations:". */
export const WithSourcesLabel: Story = { args: { sourcesLabel: {} } }

export const WithoutActions: Story = { args: { showActions: false, onFollowup: undefined } }

/** No `onRegenerate`: there is no regenerate button, and copy and the thumbs stay. */
export const WithoutRegenerate: Story = { args: { onRegenerate: undefined } }

/** `message.vote` is the verdict on record, as a saved chat loads it. The thumb opens pressed. */
export const WithRecordedVote: Story = {
  args: { message: { ...messages.answer, vote: 'down' } },
}

/** An answer that quotes its source, with the library quote. */
export const WithQuote: Story = { args: { message: messages.quoted } }

/** The same answer with the accent quote: 3px pale rail, upright ink, more room and a wash. */
export const WithAccentQuote: Story = {
  args: {
    message: messages.quoted,
    quote: { quoteRail: 'accent', quoteFont: 'regular', quoteSpacing: 'roomy', quoteTint: true },
  },
}

/**
 * `messageLabels`: the note under a stopped reply, the action row's names and tooltips, and the
 * citation tip. Hover the actions to see the tooltips.
 */
export const CustomMessageWording: Story = {
  args: {
    message: messages.stopped,
    onFollowup: undefined,
    messageLabels: {
      stopped: 'You stopped this reply',
      copyResponse: 'Copy answer',
      regenerate: 'Ask again',
      regenerateTip: 'Try again',
      goodResponse: 'Helpful',
      poorResponse: 'Not helpful',
    },
  },
}

/** `toolLabels`: the words on a tool call's chip. */
export const CustomToolWording: Story = {
  args: {
    message: { id: 20, role: 'assistant', content: '', tools: [tools.running] },
    onFollowup: undefined,
    toolLabels: { running: (name: string) => `Looking in ${name}…` },
  },
}

/** `traceLabels`: a failed turn's verdict and its Retry button, and the trace under an answer. */
export const CustomTraceWording: Story = {
  args: {
    message: messages.failed,
    onFollowup: undefined,
    traceLabels: { couldNotAnswer: 'No answer this time.', retry: 'Try again' },
  },
}
