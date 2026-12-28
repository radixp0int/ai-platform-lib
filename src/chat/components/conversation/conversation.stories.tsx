import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useMemo, useState } from 'react'
import { fn, userEvent, within } from 'storybook/test'
import { CitationsProvider } from '../../engine/citations'
import type { Message, QueuedMessage } from '../../engine/types'
import { createCannedResponder, type Responder } from '../../engine/chatEngine'
import { useChat } from '../../engine/useChat'
import { cannedTurns, messages, queue, suggestions, typeaheadPool } from '../../fixtures/chat'
import {
  NETWORK,
  networkArgTypes,
  useSimulatedResponder,
  type NetworkCondition,
} from '../../fixtures/simulatedNetwork'
import { Alert } from '../../../primitives/alert'
import { Greeting } from '../greeting'
import { Conversation } from './conversation'
import type { ConversationProps } from './types'
/** `useChat` over a responder: `conversationProps` carries the state and the callbacks. */
function Live({ responder, hint }: { responder: Responder; hint?: string }) {
  const chat = useChat(responder)
  return (
    <div className="flex h-[760px] flex-col">
      {hint && <p className="mx-auto max-w-xl px-5 pt-3 text-center text-ui-sm">{hint}</p>}
      <Conversation
        greeting={<Greeting name="Joe" salutation="Good morning" />}
        disclaimer="AI can make mistakes. Verify important details."
        {...chat.conversationProps}
        onRegenerate={chat.retry}
        onFeedback={fn()}
        suggestions={suggestions}
        typeaheadPool={typeaheadPool}
      />
    </div>
  )
}

/** The conversation over the canned responder: no wire, no socket. */
function Example() {
  // A responder must be stable across renders, or useChat rebuilds its stream.
  const responder = useMemo(() => createCannedResponder(cannedTurns), [])
  return <Live responder={responder} />
}

/**
 * The same conversation over `createWsResponder`, connected to a simulated
 * server (`../../fixtures/simulatedNetwork.ts`). Nothing leaves the page, and
 * the client code that runs is the code an app runs against a real server.
 */
function OverTheWire({ network }: { network: NetworkCondition }) {
  return <Live responder={useSimulatedResponder(network)} hint={NETWORK[network].hint} />
}

const meta = {
  title: 'Chat/Components/Conversation',
  component: Example,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Example>
export default meta
type Story = StoryObj<typeof meta>
export const Empty: Story = {}

/** The same component with the transcript handed in, so a state can be shown
 *  without a responder producing it. Every callback is a spy. */
function Static({
  transcript,
  busy = false,
  queued = [],
  held = false,
  extra,
}: {
  transcript: Message[]
  busy?: boolean
  queued?: QueuedMessage[]
  held?: boolean
  /** The optional layout, wording and loading props. */
  extra?: Pick<
    ConversationProps,
    | 'landing'
    | 'notice'
    | 'quote'
    | 'messageLabels'
    | 'toolLabels'
    | 'traceLabels'
    | 'composerLabels'
    | 'suggestionsLabels'
    | 'loading'
    | 'loadingLabel'
    | 'conversationMap'
    | 'mapLabels'
  >
}) {
  return (
    <CitationsProvider value={fn()}>
      <div className="flex h-[760px] flex-col">
        <Conversation
          greeting={<Greeting name="Joe" salutation="Good morning" />}
          disclaimer="AI can make mistakes. Verify important details."
          messages={transcript}
          busy={busy}
          queue={queued}
          held={held}
          onSubmit={fn()}
          onStop={fn()}
          onSendNow={fn()}
          onSendQueuedNow={fn()}
          onEditQueued={fn()}
          onMoveQueued={fn()}
          onRemoveQueued={fn()}
          onHold={fn()}
          onResume={fn()}
          onClearQueue={fn()}
          onRetry={fn()}
          onRegenerate={fn()}
          onFeedback={fn()}
          chain={{ state: null, start: fn(), add: fn(), run: fn(), cancel: fn() }}
          suggestions={suggestions}
          typeaheadPool={typeaheadPool}
          {...extra}
        />
      </div>
    </CitationsProvider>
  )
}

/** A finished exchange: the composer has docked to the bottom and the answer
 *  carries its sources, actions and follow-ups. */
export const Answered: Story = {
  render: () => <Static transcript={[messages.question, messages.answer]} />,
}

/** Mid-answer: the reply is still streaming, so the composer offers Stop. */
export const Streaming: Story = {
  render: () => <Static transcript={[messages.question, messages.streaming]} busy />,
}

/** Questions written while an answer runs wait in the dock above the composer. */
export const WithQueuedQuestions: Story = {
  render: () => <Static transcript={[messages.question, messages.streaming]} busy queued={queue} />,
}

/** A turn that failed outright says so in the transcript and offers a retry. */
export const FailedTurn: Story = {
  render: () => <Static transcript={[messages.question, messages.failed]} />,
}

/** `landing` lays out the page before the first message around the composer it
 *  is handed: here a navy band with the composer lifted over its edge. */
export const Landing: Story = {
  render: () => (
    <Static
      transcript={[]}
      extra={{
        landing: (composer) => (
          <>
            <div className="bg-brand-900 px-8 pt-16 pb-20 text-center text-white">
              <h1 className="text-display-lg font-light">What should we work on?</h1>
            </div>
            <div className="relative mx-auto -mt-11 max-w-[760px] px-8">{composer}</div>
          </>
        ),
      }}
    />
  ),
}

const draftQuestion: Message = {
  id: 21,
  role: 'user',
  content: 'Draft a short note asking Dana to renew the API key.',
}
const draftAnswer: Message = {
  id: 22,
  role: 'assistant',
  content:
    'Here is a draft you can send:\n\n> Hi Dana, the pricing sheets API has failed to sync since Nov 23 with an authentication error. Could you renew the key in Ingestion when you have a moment?',
  followups: ['Who else can renew API keys?', 'Check the sync log tomorrow'],
}

/** `notice` docks a standing notice above the composer, in place of the
 *  disclaimer line; `quote` styles the quotes in the answers. */
export const WithNotice: Story = {
  render: () => (
    <Static
      transcript={[draftQuestion, draftAnswer]}
      extra={{
        quote: { quoteRail: 'subtle', quoteFont: 'italic', quoteSpacing: 'snug' },
        notice: (
          <Alert
            variant="bar"
            tone="warning"
            title="Acme can make mistakes."
            secondaryAction={{ label: 'How answers are checked', onClick: fn() }}
            onDismiss={fn()}
            dismissLabel="Dismiss this notice"
          >
            Check the sources under each answer before you act on it.
          </Alert>
        ),
      }}
    />
  ),
}

type NetworkStory = StoryObj<Meta<typeof OverTheWire>>

const overTheWire = {
  render: (args) => <OverTheWire {...args} />,
  argTypes: networkArgTypes,
} satisfies NetworkStory

/**
 * A healthy server, over the wire protocol. The prompt picks what it does:
 * “support” runs three tool calls, “quote” has one fail and the model work
 * around it, “degraded” reports problems alongside a good answer, and “error”
 * has the server give up mid-answer.
 */
export const HealthyServer: NetworkStory = { ...overTheWire, args: { network: 'healthy' } }

/**
 * A slow handshake and a slow stream. The waiting state lasts long enough to
 * look at, and to queue, steer or stop while it does.
 */
export const SlowConnection: NetworkStory = { ...overTheWire, args: { network: 'slow' } }

/** No server at all: the turn fails with the transport's own message, and Retry fails again. */
export const ServerUnreachable: NetworkStory = { ...overTheWire, args: { network: 'offline' } }

/** The first attempt is refused and the second connects, so Retry is seen to work. */
export const RetrySucceeds: NetworkStory = { ...overTheWire, args: { network: 'flaky' } }

/**
 * The server goes away partway through an answer without sending an error.
 * The client treats a close as the end of the stream, so the cut-off answer
 * stays on screen as though it were whole.
 */
export const ConnectionDrops: NetworkStory = { ...overTheWire, args: { network: 'drops' } }

/**
 * The wording around the thread, all handed down from here: `messageLabels` (the note under a
 * stopped reply and the action row), `composerLabels` (the box's placeholder),
 * `suggestionsLabels` (the sparkle menu) and, not shown, `toolLabels` and `traceLabels`.
 */
export const CustomWording: Story = {
  render: () => (
    <Static
      transcript={[messages.question, messages.stopped]}
      extra={{
        messageLabels: { stopped: 'You stopped this reply', copyResponse: 'Copy answer' },
        composerLabels: { placeholder: 'Ask about your contracts…' },
        suggestionsLabels: { heading: 'Popular right now', menuName: 'Popular questions' },
      }}
    />
  ),
}

/**
 * A past conversation on its way: placeholders where the thread will be, in
 * place of the greeting. The composer is docked and takes a draft, but holds
 * its send until `loading` ends.
 */
export const Loading: Story = {
  render: () => <Static transcript={[]} extra={{ loading: true }} />,
}

/** Messages already in hand are not shown while `loading` — it is another chat that is coming. */
export const LoadingOverEarlierMessages: Story = {
  render: () => (
    <Static transcript={[messages.question, messages.answer]} extra={{ loading: true }} />
  ),
}

/** The host's own words for the screen reader. */
export const LoadingWithLabel: Story = {
  render: () => (
    <Static
      transcript={[]}
      extra={{ loading: true, loadingLabel: 'Opening “Duplicate invoice checks”…' }}
    />
  ),
}

/** What the host does: `loading` while the fetch runs, then the messages. Press Reopen to watch it again. */
function Reopens() {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), 1800)
    return () => clearTimeout(timer)
  }, [loading])
  return (
    <>
      <div className="px-5 pt-3">
        <button
          type="button"
          onClick={() => setLoading(true)}
          className="rounded-control border border-line px-3 py-1 text-ui-sm"
        >
          Reopen
        </button>
      </div>
      <Static transcript={[messages.question, messages.answer]} extra={{ loading }} />
    </>
  )
}

export const OpensAPastConversation: Story = { render: () => <Reopens /> }

/** Fourteen questions, each answered in a different shape, so the map has
 *  something to draw: a table, a chart, code, a list, a quote and plain text. */
const LONG_ANSWERS = [
  'Renewals need two approvals [1]. Prices rise 3% in March [2].',
  '| Account | Renews | Value |\n| - | - | - |\n| Acme | 14 Jan | $120k |\n| Birch | 2 Feb | $80k |',
  '```chart\n{"type":"column","title":"Tickets by day","labels":["Mon","Tue","Wed","Thu"],"values":[4,6,3,8]}\n```',
  '- Check the owner\n- Confirm the date\n- Send the notice',
  "```sql\nSELECT account, renews_on\nFROM contracts\nWHERE renews_on < now() + interval '30 days';\n```",
  '> Prices rise 3% each March, unless the account is on a multi-year term.\n\nThat is the policy as written.',
]
const LONG_QUESTIONS = [
  'What renews soon?',
  'Which accounts are those?',
  'Show me tickets by day',
  'What should I do first?',
  'Write the query for it',
  'What does the pricing policy say?',
]
const LONG_CHAT: Message[] = Array.from({ length: 14 }, (_, n) => [
  {
    id: n * 2 + 1,
    role: 'user' as const,
    content: `${LONG_QUESTIONS[n % LONG_QUESTIONS.length]}${n >= LONG_QUESTIONS.length ? ` (follow-up ${Math.floor(n / LONG_QUESTIONS.length)})` : ''}`,
  },
  {
    id: n * 2 + 2,
    role: 'assistant' as const,
    content:
      `${LONG_ANSWERS[n % LONG_ANSWERS.length]}\n\nThis answer is padded so that the thread runs long enough to scroll.\n\n` +
      'Each paragraph here only exists to give the map something to measure.\n\n'.repeat(2),
  },
]).flat()

/**
 * The conversation map as a handle at the top right. Point at it and the chat
 * opens in miniature; click it to keep it open, and its minus (or Escape) folds
 * it back. The chat slides over while it is kept open, so nothing is covered.
 * Needs a window 1024px wide, and a chat longer than two screens.
 */
export const MapHoverCorner: Story = {
  render: () => <Static transcript={LONG_CHAT} extra={{ conversationMap: 'corner' }} />,
}

/**
 * The hover corner after a click: the map stays open and the chat slides left to
 * make room, so no answer is covered. Its minus (or Escape) folds it back.
 */
export const MapHoverCornerKeptOpen: Story = {
  render: () => <Static transcript={LONG_CHAT} extra={{ conversationMap: 'corner' }} />,
  play: async ({ canvasElement }) => {
    const handle = await within(canvasElement).findByRole('button', { name: /Conversation map/ })
    await userEvent.click(handle)
  },
}

/** The conversation map as a list of questions in a panel on the right. The
 *  question being read is marked, and the list follows the chat as it scrolls. */
export const MapOutline: Story = {
  render: () => <Static transcript={LONG_CHAT} extra={{ conversationMap: 'outline' }} />,
}

/**
 * The outline folded to its handle. It sits in the same corner as the hover
 * corner's handle, so the style never changes where the map is.
 */
export const MapOutlineFolded: Story = {
  render: () => <Static transcript={LONG_CHAT} extra={{ conversationMap: 'outline' }} />,
  play: async ({ canvasElement }) => {
    const fold = await within(canvasElement).findByRole('button', {
      name: 'Minimize the outline',
    })
    await userEvent.click(fold)
  },
}

/** A scrollbar that takes room, as on Windows or with a mouse on a Mac set to always show them. */
const CLASSIC_SCROLLBAR = `
  .classic-scrollbar *::-webkit-scrollbar { width: 17px; background: #e5e5e5; }
  .classic-scrollbar *::-webkit-scrollbar-thumb { background: #9a9a9a; }
`

/**
 * The hover corner beside a 17px scrollbar. The handle is 20px in from the edge,
 * so it clears the bar rather than sitting on it. The same goes for the
 * outline's folded handle.
 */
export const MapWithClassicScrollbar: Story = {
  render: () => (
    <div className="classic-scrollbar">
      <style>{CLASSIC_SCROLLBAR}</style>
      <Static transcript={LONG_CHAT} extra={{ conversationMap: 'corner' }} />
    </div>
  ),
}

/** Three hundred exchanges, each question numbered. */
const VERY_LONG_CHAT: Message[] = Array.from({ length: 300 }, (_, i): Message[] => [
  { id: i * 2 + 1, role: 'user', content: `Question ${i + 1} of 300` },
  { ...messages.answer, id: i * 2 + 2 },
]).flat()

function LongLive() {
  const responder = useMemo(() => createCannedResponder(cannedTurns), [])
  const chat = useChat(responder, { initialMessages: VERY_LONG_CHAT })
  return (
    <div className="flex h-[760px] flex-col">
      <Conversation
        {...chat.conversationProps}
        suggestions={suggestions}
        conversationMap="outline"
      />
    </div>
  )
}

/**
 * A very long chat. Only the messages near the screen are kept in the page, so
 * it scrolls, streams and jumps from the outline as a short one does.
 */
export const VeryLong: Story = { render: () => <LongLive /> }
