import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { suggestions } from '../../fixtures/chat'
import { useChat } from '../../engine/useChat'
import type { Responder } from '../../engine/chatEngine'
import type { Message, Source } from '../../engine/types'
import { Conversation } from './conversation'
import type { ConversationProps } from './types'

afterEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

const SOURCES: Source[] = [
  { id: 1, title: 'Policy', markdown: 'Renewals need two approvals.' },
  { id: 2, title: 'Pricing', markdown: 'Prices rise 3%.' },
]
const question: Message = { id: 1, role: 'user', content: 'What renews soon?' }
const answer: Message = {
  id: 2,
  role: 'assistant',
  content: 'Renewals need two approvals [1].',
  sources: SOURCES,
}

function props(over: Partial<ConversationProps> = {}): ConversationProps {
  return {
    busy: false,
    queue: [],
    held: false,
    onSubmit: vi.fn(),
    onStop: vi.fn(),
    onSendNow: vi.fn(),
    onSendQueuedNow: vi.fn(),
    onEditQueued: vi.fn(),
    onMoveQueued: vi.fn(),
    onRemoveQueued: vi.fn(),
    onHold: vi.fn(),
    onResume: vi.fn(),
    onClearQueue: vi.fn(),
    chain: { state: null, start: vi.fn(), add: vi.fn(), run: vi.fn(), cancel: vi.fn() },
    suggestions,
    messages: [],
    onRetry: vi.fn(),
    ...over,
  } as ConversationProps
}

describe('Conversation, before the first message', () => {
  it('lays out the greeting, the composer and today’s suggestions', () => {
    render(<Conversation {...props({ greeting: <h1>Good morning</h1> })} />)
    expect(screen.getByRole('heading', { name: 'Good morning' })).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    // No disclaimer line or notice yet: those belong to a chat that has begun.
    expect(screen.queryByText('Check the sources.')).not.toBeInTheDocument()
  })

  it('hands the composer to a landing page the host lays out', () => {
    render(
      <Conversation
        {...props({
          landing: (composer) => (
            <section aria-label="Landing">
              <p>Welcome</p>
              {composer}
            </section>
          ),
        })}
      />,
    )
    const landing = screen.getByRole('region', { name: 'Landing' })
    expect(within(landing).getByText('Welcome')).toBeInTheDocument()
    expect(within(landing).getByRole('textbox')).toBeInTheDocument()
  })
})

describe('Conversation, once the chat has begun', () => {
  it('shows each message, with the composer and the disclaimer under them', () => {
    render(
      <Conversation
        {...props({ messages: [question, answer], disclaimer: 'Check the sources.' })}
      />,
    )
    expect(screen.getByText('What renews soon?')).toBeInTheDocument()
    expect(screen.getByText(/Renewals need two approvals/)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.getByText('Check the sources.')).toBeInTheDocument()
  })

  it('renders a restored surface alongside the reply text and lets the host handle actions', async () => {
    const savedAnswer: Message = { ...answer, surfaceReferences: [{ surfaceId: 'renewals' }] }
    const openSurface = vi.fn()
    const renderAssistantSurface = vi.fn((message: Message) => (
      <button type="button" onClick={() => openSurface(message.surfaceReferences?.[0].surfaceId)}>
        Review renewals
      </button>
    ))
    render(
      <Conversation {...props({ messages: [question, savedAnswer], renderAssistantSurface })} />,
    )

    expect(screen.getByText(/Renewals need two approvals/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Review renewals' }))
    expect(renderAssistantSurface).toHaveBeenCalledExactlyOnceWith(savedAnswer)
    expect(openSurface).toHaveBeenCalledExactlyOnceWith('renewals')
  })

  it('passes the host’s chart controls on to the charts in its answers', () => {
    const chart = {
      type: 'column',
      title: 'Tickets',
      labels: ['Mon', 'Tue'],
      values: [4, 6],
    }
    const chartAnswer: Message = {
      ...answer,
      content: '```chart\n' + JSON.stringify(chart) + '\n```',
    }
    const { unmount } = render(<Conversation {...props({ messages: [question, chartAnswer] })} />)
    expect(screen.getByRole('button', { name: 'Download chart as PNG' })).toBeInTheDocument()
    unmount()
    render(
      <Conversation
        {...props({ messages: [question, chartAnswer], chart: { download: false } })}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Download chart as PNG' })).toBeNull()
  })

  it('swaps the disclaimer for a standing notice while one shows', () => {
    render(
      <Conversation
        {...props({
          messages: [question, answer],
          disclaimer: 'Check the sources.',
          notice: <p>Scheduled maintenance tonight.</p>,
        })}
      />,
    )
    expect(screen.getByText('Scheduled maintenance tonight.')).toBeInTheDocument()
    expect(screen.queryByText('Check the sources.')).not.toBeInTheDocument()
  })

  it('puts no label over the sources of a cited answer unless one is asked for', () => {
    render(<Conversation {...props({ messages: [question, answer] })} />)
    expect(screen.queryByRole('group', { name: /Citations/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('labels them "Citations:" for an empty sourcesLabel', () => {
    render(<Conversation {...props({ messages: [question, answer], sourcesLabel: {} })} />)
    const group = screen.getByRole('group', { name: 'Citations:' })
    expect(within(group).getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('hands its sourcesLabel to every answer’s sources', () => {
    const second: Message = { ...answer, id: 3, content: 'Prices rise 3% [2].' }
    render(
      <Conversation
        {...props({
          messages: [question, answer, { id: 4, role: 'user', content: 'And prices?' }, second],
          sourcesLabel: { text: 'References', icon: <svg data-testid="mine" />, bold: true },
        })}
      />,
    )
    const groups = screen.getAllByRole('group', { name: 'References' })
    expect(groups).toHaveLength(2)
    expect(screen.getAllByTestId('mine')).toHaveLength(2)
    expect(screen.queryByText('Citations:')).not.toBeInTheDocument()
    expect(screen.getAllByText('References')[0].parentElement).toHaveClass('font-bold')
  })

  it('leaves the label row out of every answer for a null sourcesLabel', () => {
    render(<Conversation {...props({ messages: [question, answer], sourcesLabel: null })} />)
    expect(screen.queryByRole('group', { name: /Citations/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('hands its thinkingLabels to every answer’s reasoning block', () => {
    const reasoned: Message = { ...answer, id: 3, thinking: 'Weighing it', thinkingSec: 4 }
    render(
      <Conversation
        {...props({
          messages: [question, reasoned],
          thinkingLabels: { thought: (seconds) => `Reasoned for ${seconds}s` },
        })}
      />,
    )
    expect(screen.getByRole('button', { name: 'Reasoned for 4s' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Thought for/ })).not.toBeInTheDocument()
  })

  it('keeps the library reasoning wording when it is given none', () => {
    const reasoned: Message = { ...answer, id: 3, thinking: 'Weighing it', thinkingSec: 4 }
    render(<Conversation {...props({ messages: [question, reasoned] })} />)
    expect(screen.getByRole('button', { name: 'Thought for 4s' })).toBeInTheDocument()
  })
})

describe('Conversation, while a turn waits for its first event', () => {
  const asked: Message = { id: 4, role: 'user', content: 'And prices?' }
  // What useChat adds the moment a question is sent.
  const opening: Message = {
    id: 5,
    role: 'assistant',
    content: '',
    thinking: '',
    thinkingActive: true,
  }
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  // The composer and copy buttons have status regions of their own; the line
  // is the paragraph.
  const lines = () => screen.queryAllByRole('status').filter((el) => el.tagName === 'P')

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('says it is working on it under the turn that has started', () => {
    render(
      <Conversation {...props({ busy: true, messages: [question, answer, asked, opening] })} />,
    )
    wait(200)
    expect(lines()).toHaveLength(1)
    expect(lines()[0]).toHaveTextContent('Working on it…')
  })

  it('does so even with reasoning switched off, from the turn being busy', () => {
    const gated: Message = { id: 5, role: 'assistant', content: '' }
    render(<Conversation {...props({ busy: true, messages: [question, answer, asked, gated] })} />)
    wait(200)
    expect(lines()).toHaveLength(1)
    expect(lines()[0]).toHaveTextContent('Working on it…')
  })

  it('speaks for the newest turn only, not an older empty one', () => {
    // A past turn that finished with nothing to show must not wait again
    // because a later turn is running.
    const quiet: Message = { id: 2, role: 'assistant', content: '', thinkingActive: true }
    render(<Conversation {...props({ busy: true, messages: [question, quiet, asked, opening] })} />)
    wait(200)
    expect(lines()).toHaveLength(1)
  })

  it('says nothing once the turn is over', () => {
    render(<Conversation {...props({ busy: false, messages: [question, opening] })} />)
    wait(60_000)
    expect(lines()).toHaveLength(0)
  })

  it('hands its pendingLabel to the turn’s line', () => {
    render(
      <Conversation
        {...props({
          busy: true,
          messages: [question, opening],
          pendingLabel: [{ text: 'Checking your sources…' }],
        })}
      />,
    )
    wait(200)
    expect(lines()[0]).toHaveTextContent('Checking your sources…')
    expect(screen.queryByText('Working on it…')).not.toBeInTheDocument()
  })

  it('says nothing for a null pendingLabel', () => {
    render(
      <Conversation
        {...props({ busy: true, messages: [question, opening], pendingLabel: null })}
      />,
    )
    wait(60_000)
    expect(lines()).toHaveLength(0)
  })
})

describe('Conversation, your own words', () => {
  const stopped: Message = { ...answer, stopped: true }

  it('hands its messageLabels to every message', () => {
    render(
      <Conversation
        {...props({
          messages: [question, stopped],
          messageLabels: { stopped: 'You stopped this reply', copyQuestion: 'Copy what I asked' },
        })}
      />,
    )
    expect(screen.getByText('You stopped this reply')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy what I asked' })).toBeInTheDocument()
  })

  it('hands its toolLabels and traceLabels to every message', () => {
    const calling: Message = {
      id: 3,
      role: 'assistant',
      content: '',
      tools: [{ toolCallId: 't1', name: 'search_docs', status: 'started' }],
    }
    const failed: Message = {
      id: 4,
      role: 'assistant',
      content: '',
      error: { message: 'Down' },
      trace: { status: 'failed', startedAt: 0, ms: 900, steps: [] },
    }
    render(
      <Conversation
        {...props({
          messages: [question, calling, failed],
          toolLabels: { running: (name) => `Searching ${name}…` },
          traceLabels: { couldNotAnswer: 'No answer this time.' },
        })}
      />,
    )
    expect(screen.getByText('Searching search_docs…')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('No answer this time.')
  })

  it('hands its composerLabels to the box, before the first message and after', () => {
    const composerLabels = { placeholder: 'Ask about your contracts…' }
    const { rerender } = render(<Conversation {...props({ composerLabels, suggestions: [] })} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask about your contracts…')
    rerender(<Conversation {...props({ composerLabels, messages: [question, answer] })} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask about your contracts…')
  })

  it('shows the placeholder on the empty page when there is no suggestion to type there instead', () => {
    render(<Conversation {...props({ suggestions: [] })} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask anything…')
  })

  it('leaves the box bare for the suggestion it types there', () => {
    render(<Conversation {...props()} />)
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', '')
  })

  it('heads the suggestions on the empty page with your heading', () => {
    render(<Conversation {...props({ suggestionsLabels: { heading: 'Try asking' } })} />)
    expect(screen.getByRole('heading', { name: 'Try asking' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Suggested for today' })).not.toBeInTheDocument()
  })

  it('hands the same wording to the sparkle menu once the chat has begun', async () => {
    render(
      <Conversation
        {...props({
          messages: [question, answer],
          suggestionsLabels: { menuName: 'Things to try', heading: 'Try asking' },
        })}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /suggested questions/i }))
    expect(screen.getByRole('dialog', { name: 'Things to try' })).toBeInTheDocument()
    expect(screen.getByText('Try asking')).toBeInTheDocument()
  })

  it('keeps the library wording when it is given none', () => {
    render(<Conversation {...props({ messages: [question, stopped] })} />)
    expect(screen.getByText('Stopped')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Ask anything…')
  })
})

describe('Conversation, loading a past conversation', () => {
  const LOADING = 'Loading the conversation…'
  const greeting = <h1>Good morning</h1>
  const box = () => screen.getByRole('textbox')

  it('shows placeholders in place of the greeting, which a new chat would have drawn', () => {
    render(<Conversation {...props({ loading: true, greeting })} />)
    expect(screen.getByText(LOADING)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Good morning' })).not.toBeInTheDocument()
  })

  it('draws no suggestions for the empty page while it loads', () => {
    render(<Conversation {...props({ loading: true, greeting })} />)
    expect(screen.queryByRole('region', { name: 'Suggested for today' })).not.toBeInTheDocument()
  })

  it('takes the host’s words for the screen reader', () => {
    render(
      <Conversation
        {...props({ loading: true, loadingLabel: 'Opening “Duplicate invoice checks”…' })}
      />,
    )
    expect(screen.getByText('Opening “Duplicate invoice checks”…')).toBeInTheDocument()
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument()
  })

  it('does not draw messages it was handed while it loads', () => {
    render(<Conversation {...props({ loading: true, messages: [question, answer] })} />)
    expect(screen.getByText(LOADING)).toBeInTheDocument()
    expect(screen.queryByText('What renews soon?')).not.toBeInTheDocument()
  })

  it('docks one composer under the thread, so the page does not jump when it arrives', () => {
    render(<Conversation {...props({ loading: true })} />)
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

  it('lets the reader start a draft but sends nothing until it ends', async () => {
    const given = props({ loading: true })
    render(<Conversation {...given} />)
    await userEvent.type(box(), 'a question{Enter}')
    expect(box()).toHaveValue('a question')
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled()
    expect(given.onSubmit).not.toHaveBeenCalled()
  })

  it('swaps the placeholders for the messages when it ends, and sends from then on', async () => {
    const given = props({ loading: true })
    const { rerender } = render(<Conversation {...given} />)
    await userEvent.type(box(), 'a question')

    rerender(<Conversation {...given} loading={false} messages={[question, answer]} />)
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument()
    expect(screen.getByText('What renews soon?')).toBeInTheDocument()
    // The draft survived the wait, and now goes.
    expect(box()).toHaveValue('a question')
    await userEvent.keyboard('{Enter}')
    expect(given.onSubmit).toHaveBeenCalledExactlyOnceWith('a question')
  })

  it('is a new chat again if it ends with nothing', () => {
    const given = props({ loading: true, greeting })
    const { rerender } = render(<Conversation {...given} />)
    rerender(<Conversation {...given} loading={false} />)
    expect(screen.getByRole('heading', { name: 'Good morning' })).toBeInTheDocument()
    expect(screen.queryByText(LOADING)).not.toBeInTheDocument()
  })

  it('keeps the standing notice over the composer while it loads', () => {
    render(
      <Conversation
        {...props({
          loading: true,
          notice: <p>Scheduled maintenance.</p>,
          disclaimer: 'Verify it.',
        })}
      />,
    )
    expect(screen.getByText('Scheduled maintenance.')).toBeInTheDocument()
    expect(screen.queryByText('Verify it.')).not.toBeInTheDocument()
  })
})

describe('Conversation feedback', () => {
  it('reports the local message id to the host when a vote changes', async () => {
    const onVoteChange = vi.fn()
    render(<Conversation {...props({ messages: [question, answer], onVoteChange })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Poor response' }))
    expect(onVoteChange).toHaveBeenCalledWith(answer.id, 'down')
  })

  it('sends each answer back with its own id and question', async () => {
    const onFeedback = vi.fn()
    const thread: Message[] = [
      { id: 1, role: 'user', content: 'First?' },
      { id: 2, serverId: 'resp_1', role: 'assistant', content: 'One.' },
      { id: 3, role: 'user', content: 'Second?' },
      { id: 4, serverId: 'resp_2', role: 'assistant', content: 'Two.' },
    ]
    render(<Conversation {...props({ messages: thread, onFeedback })} />)
    const [first, second] = screen.getAllByRole('button', { name: 'Good response' })
    await userEvent.click(second)
    await userEvent.click(first)
    expect(onFeedback.mock.calls.map(([sent]) => sent)).toEqual([
      { serverId: 'resp_2', vote: 'up', question: 'Second?', answer: 'Two.' },
      { serverId: 'resp_1', vote: 'up', question: 'First?', answer: 'One.' },
    ])
  })
})

describe('Conversation regenerate and recorded votes', () => {
  const thread: Message[] = [
    { id: 1, role: 'user', content: 'First?' },
    { id: 2, role: 'assistant', content: 'One.', vote: 'down' },
    { id: 3, role: 'user', content: 'Second?' },
    { id: 4, role: 'assistant', content: 'Two.' },
  ]

  it('offers regenerate under each answer once the host can act on it, with that answer’s id', async () => {
    const onRegenerate = vi.fn()
    render(<Conversation {...props({ messages: thread, onRegenerate })} />)
    const [first, second] = screen.getAllByRole('button', { name: 'Regenerate response' })
    await userEvent.click(second)
    await userEvent.click(first)
    expect(onRegenerate.mock.calls).toEqual([[4], [2]])
  })

  it('draws no regenerate button without a handler', () => {
    render(<Conversation {...props({ messages: thread })} />)
    expect(screen.queryByRole('button', { name: 'Regenerate response' })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Good response' })).toHaveLength(2)
  })

  it('shows the verdict each answer has on record', () => {
    render(<Conversation {...props({ messages: thread })} />)
    const [first, second] = screen.getAllByRole('button', { name: 'Poor response' })
    expect(first).toHaveAttribute('aria-pressed', 'true')
    expect(second).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('Conversation, with a conversation map', () => {
  const turns: Message[] = [1, 2, 3].flatMap((n) => [
    { id: n * 2 - 1, role: 'user', content: `Question ${n}` } as Message,
    { id: n * 2, role: 'assistant', content: `Answer ${n}` } as Message,
  ])

  /** jsdom lays nothing out: say how tall the thread and its window are. */
  function sized(viewHeight: number, scrollHeight: number) {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(viewHeight)
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight)
  }

  it('marks each message so the map can find it', () => {
    render(<Conversation {...props({ messages: turns })} />)
    expect(document.querySelectorAll('[data-message-id]')).toHaveLength(6)
  })

  it('has no map unless asked, however long the chat', () => {
    sized(500, 5000)
    render(<Conversation {...props({ messages: turns })} />)
    expect(screen.queryByRole('group', { name: 'Conversation map' })).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
  })

  it('has none while the chat is short', () => {
    sized(500, 900)
    render(<Conversation {...props({ messages: turns, conversationMap: 'corner' })} />)
    expect(screen.queryByRole('group', { name: 'Conversation map' })).not.toBeInTheDocument()
  })

  it('puts a handle in the corner once the chat runs long, and keeps it open on click', async () => {
    sized(500, 5000)
    render(<Conversation {...props({ messages: turns, conversationMap: 'corner' })} />)
    const handle = await screen.findByRole('button', { name: /Conversation map/ })
    await userEvent.click(handle)
    expect(handle).toHaveAttribute('aria-pressed', 'true')
  })

  it('puts the corner handle at the top right, as the folded outline does', async () => {
    sized(500, 5000)
    render(<Conversation {...props({ messages: turns, conversationMap: 'corner' })} />)
    const corner = (await screen.findByRole('button', { name: /Conversation map/ })).closest(
      '[role="group"]',
    )
    expect(corner).toHaveClass('right-5')
    expect(corner).not.toHaveClass('left-5')
  })

  it('makes room for a kept-open corner map at the right, and gives it back', async () => {
    sized(500, 5000)
    const { container } = render(
      <Conversation {...props({ messages: turns, conversationMap: 'corner' })} />,
    )
    const thread = container.querySelector('.overflow-y-auto')!
    expect(thread).not.toHaveClass('lg:pr-[200px]')
    const handle = await screen.findByRole('button', { name: /Conversation map/ })
    await userEvent.click(handle)
    expect(thread).toHaveClass('lg:pr-[200px]')
    expect(thread).not.toHaveClass('lg:pl-[200px]')
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the conversation map' }))
    expect(thread).not.toHaveClass('lg:pr-[200px]')
  })

  it('lists the questions in an outline, which folds to a handle and back', async () => {
    sized(500, 5000)
    render(<Conversation {...props({ messages: turns, conversationMap: 'outline' })} />)
    expect(await screen.findByText('3 questions · pick one to jump')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Minimize the outline' }))
    expect(screen.queryByText('3 questions · pick one to jump')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show the outline' }))
    expect(screen.getByText('3 questions · pick one to jump')).toBeInTheDocument()
  })

  it('takes the host’s words for the map', async () => {
    sized(500, 5000)
    render(
      <Conversation
        {...props({
          messages: turns,
          conversationMap: 'outline',
          mapLabels: { outlineTitle: 'Your questions' },
        })}
      />,
    )
    expect(await screen.findByText('Your questions')).toBeInTheDocument()
  })
})

describe('Conversation on useChat', () => {
  const respond: Responder = async function* () {
    yield { type: 'content', delta: 'Two approvals.' }
    yield { type: 'done' }
  }
  function Chat() {
    const chat = useChat(respond)
    return <Conversation {...chat.conversationProps} suggestions={[]} />
  }

  it('runs a turn from the spread alone', async () => {
    render(<Chat />)
    await userEvent.type(screen.getByRole('textbox'), 'What renews?{Enter}')
    expect(await screen.findByText('Two approvals.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /regenerate/i })).not.toBeInTheDocument()
  })
})

describe('Conversation, the first send', () => {
  const box = () => screen.getByRole<HTMLTextAreaElement>('textbox')

  it.each([
    ['the empty state', undefined],
    ['a host’s landing', ((composer) => <div>{composer}</div>) as ConversationProps['landing']],
  ])('keeps focus in the message box from %s', (_, landing) => {
    const { rerender } = render(<Conversation {...props({ landing })} />)
    const opening = box()
    opening.focus()
    rerender(<Conversation {...props({ landing, messages: [question] })} />)
    expect(box()).not.toBe(opening)
    expect(box()).toHaveFocus()
  })

  it('moves focus to the box from a suggestion that goes with the page', () => {
    const landing = () => <button type="button">Ask this</button>
    const { rerender } = render(<Conversation {...props({ landing })} />)
    screen.getByRole('button', { name: 'Ask this' }).focus()
    rerender(<Conversation {...props({ landing, messages: [question] })} />)
    expect(box()).toHaveFocus()
  })

  it('takes focus from nowhere else', () => {
    const { rerender } = render(<Conversation {...props()} />)
    rerender(<Conversation {...props({ messages: [question] })} />)
    expect(document.body).toHaveFocus()
  })
})
