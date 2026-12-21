import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { CitationsProvider } from '../../engine/citations'
import type { AskedOverScope, Message, Source } from '../../engine/types'
import { ChatMessage } from './chat-message'

afterEach(() => {
  window.localStorage.clear()
  window.sessionStorage.clear()
})

const answer: Message = {
  id: 1,
  role: 'assistant',
  content: 'The pricing sheets API has failed since 04:10.',
  trace: { status: 'ok', startedAt: 0, ms: 6_200, steps: [] },
}
const SOURCES: Source[] = [
  { id: 1, title: 'Policy', markdown: 'Renewals need two approvals.' },
  { id: 2, title: 'Pricing', markdown: 'Prices rise 3%.' },
]
const asked: AskedOverScope = {
  total: 412,
  chips: [
    { kind: 'scope', label: 'All sources' },
    { kind: 'facet', prefix: 'Team', label: 'Finance' },
    { kind: 'facet', prefix: 'Region', label: 'EMEA' },
  ],
  capturedAt: '2026-03-01T00:00:00Z',
}
const user = (extra: Partial<Message> = {}): Message => ({
  id: 2,
  role: 'user',
  content: 'What renews soon?',
  ...extra,
})

describe('ChatMessage, the row under an answer', () => {
  it('keeps the turn’s details when the action buttons are off', () => {
    render(<ChatMessage message={answer} showActions={false} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Good response' })).toBeNull()
    expect(screen.getByRole('button', { name: /6\.2s/ })).toBeTruthy()
  })

  it('draws no row for an answer with neither', () => {
    render(<ChatMessage message={{ ...answer, trace: undefined }} showActions={false} />)
    expect(screen.queryAllByRole('button')).toEqual([])
  })

  it('offers copy, regenerate and a vote under a finished answer', () => {
    render(<ChatMessage message={answer} onRegenerate={() => {}} />)
    for (const name of ['Copy response', 'Regenerate response', 'Good response', 'Poor response']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('draws no regenerate button until the host can act on it, and keeps the rest', () => {
    render(<ChatMessage message={answer} />)
    expect(screen.queryByRole('button', { name: 'Regenerate response' })).toBeNull()
    for (const name of ['Copy response', 'Good response', 'Poor response']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
  })

  it('hands the host the answer to regenerate, and waits while a turn is in flight', async () => {
    const onRegenerate = vi.fn()
    const { rerender } = render(<ChatMessage message={answer} onRegenerate={onRegenerate} />)
    await userEvent.click(screen.getByRole('button', { name: 'Regenerate response' }))
    expect(onRegenerate).toHaveBeenCalledExactlyOnceWith(answer.id)

    rerender(<ChatMessage message={answer} onRegenerate={onRegenerate} busy />)
    const held = screen.getByRole('button', { name: 'Regenerate response' })
    expect(held).toBeDisabled()
    await userEvent.click(held)
    expect(onRegenerate).toHaveBeenCalledTimes(1)
  })

  it('takes regenerate away with the other buttons when actions are off', () => {
    render(<ChatMessage message={answer} onRegenerate={() => {}} showActions={false} />)
    expect(screen.queryByRole('button', { name: 'Regenerate response' })).toBeNull()
  })

  it('takes a vote back on a second press, and one vote at a time', async () => {
    render(<ChatMessage message={answer} />)
    const up = screen.getByRole('button', { name: 'Good response' })
    const down = screen.getByRole('button', { name: 'Poor response' })
    await userEvent.click(up)
    expect(up).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(down)
    expect(up).toHaveAttribute('aria-pressed', 'false')
    expect(down).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(down)
    expect(down).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(up)
    await userEvent.click(up)
    expect(up).toHaveAttribute('aria-pressed', 'false')
  })

  it('opens the turn’s details from its duration, and shuts them', async () => {
    render(<ChatMessage message={answer} />)
    const handle = screen.getByRole('button', { name: /6\.2s/ })
    expect(handle).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(handle)
    expect(handle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Answered in 6.2s')).toBeInTheDocument()
  })

  it('has no row while the answer streams, is still thinking, has no words or has failed', () => {
    const { rerender } = render(<ChatMessage message={{ ...answer, streaming: true }} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
    rerender(<ChatMessage message={{ ...answer, thinkingActive: true }} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
    rerender(<ChatMessage message={{ ...answer, content: '' }} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
    rerender(<ChatMessage message={{ ...answer, error: { message: 'Down' } }} />)
    expect(screen.queryByRole('button', { name: 'Copy response' })).toBeNull()
  })

  it('tightens its row in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <ChatMessage message={answer} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button', { name: 'Good response' })).toHaveClass('size-8')
  })
})

describe('ChatMessage question', () => {
  it('shows attachments from a saved message', () => {
    render(<ChatMessage message={user({ attachments: [{ name: 'report.pdf', id: 'file-1' }] })} />)
    expect(screen.getByText('report.pdf')).toBeInTheDocument()
  })

  it('shows what was asked, with a way to copy it', () => {
    render(<ChatMessage message={user()} />)
    expect(screen.getByText('What renews soon?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy question' })).toBeInTheDocument()
  })

  it('has no copy when the actions are off', () => {
    render(<ChatMessage message={user()} showActions={false} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('is a smaller bubble in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <ChatMessage message={user()} />
      </UiSizeProvider>,
    )
    expect(screen.getByText('What renews soon?')).toHaveClass('max-w-[85%]')
  })

  it('shows what it was asked over above the bubble, and says if the filters changed', async () => {
    const onRestoreScope = vi.fn()
    render(
      <ChatMessage
        message={user({ askedOver: asked })}
        scopeChips={[]}
        onRestoreScope={onRestoreScope}
        scopeUnit="documents"
      />,
    )
    const strip = screen.getByRole('button', { name: 'Filters used: 412 documents, changed since' })
    await userEvent.click(strip)
    await userEvent.click(screen.getByRole('button', { name: 'Use these filters again' }))
    expect(onRestoreScope).toHaveBeenCalledWith(asked)
  })

  it('offers no way back when the host gave none, and a smaller strip when compact', () => {
    render(
      <UiSizeProvider value="compact">
        <ChatMessage message={user({ askedOver: asked })} />
      </UiSizeProvider>,
    )
    expect(screen.getByRole('button', { name: /Filters used/ })).toHaveTextContent('All sources')
    expect(screen.getByRole('button', { name: /Filters used/ })).not.toHaveTextContent(
      'Team: Finance',
    )
  })

  it('draws no strip for a question with no recorded scope', () => {
    render(<ChatMessage message={user()} />)
    expect(screen.queryByRole('button', { name: /Filters used/ })).not.toBeInTheDocument()
  })
})

describe('ChatMessage answer parts', () => {
  it('shows what the assistant thought, the tools it ran and the answer', () => {
    render(
      <ChatMessage
        message={{
          ...answer,
          thinking: 'Weighing it',
          thinkingSec: 3,
          tools: [{ toolCallId: 't1', name: 'search_docs', status: 'completed' }],
        }}
      />,
    )
    expect(screen.getByText('Thought for 3s')).toBeInTheDocument()
    expect(screen.getByText('search_docs')).toBeInTheDocument()
    expect(screen.getByText(/pricing sheets API/)).toBeInTheDocument()
  })

  it('shows no tools or thinking when there are none, and an empty tool list too', () => {
    render(<ChatMessage message={{ ...answer, tools: [] }} />)
    expect(screen.queryByText(/Thought for|Thinking/)).not.toBeInTheDocument()
  })

  it('shows an answer that is still being thought about, with no words yet', () => {
    render(
      <ChatMessage
        message={{
          id: 3,
          role: 'assistant',
          content: '',
          thinking: 'Hmm',
          thinkingActive: true,
          streaming: true,
        }}
      />,
    )
    expect(screen.getByText('Thinking…')).toBeInTheDocument()
  })

  it('says it was stopped', () => {
    render(<ChatMessage message={{ ...answer, stopped: true }} />)
    expect(screen.getByText('Stopped')).toBeInTheDocument()
  })

  it('draws smaller text in the compact size', () => {
    const { container } = render(
      <UiSizeProvider value="compact">
        <ChatMessage message={{ ...answer, stopped: true }} />
      </UiSizeProvider>,
    )
    expect(container.querySelector('.max-w-\\[68ch\\]')).toHaveClass('text-sm')
    expect(screen.getByText('Stopped')).toHaveClass('text-label')
  })

  it('takes the quote style it is given', () => {
    const { container } = render(
      <ChatMessage message={{ ...answer, content: '> quoted' }} quote={{ quoteTint: true }} />,
    )
    expect(container.querySelector('blockquote')).toHaveClass('bg-quote-tint')
  })
})

describe('ChatMessage charts', () => {
  const chartAnswer: Message = {
    ...answer,
    content:
      '```chart\n{"type":"column","title":"Tickets","labels":["Mon","Tue"],"values":[4,6]}\n```',
  }

  it('draws a chart with a download button, and takes the host’s controls for it', () => {
    const { unmount } = render(<ChatMessage message={chartAnswer} />)
    expect(screen.getByRole('button', { name: 'Download chart as PNG' })).toBeInTheDocument()
    unmount()
    render(<ChatMessage message={chartAnswer} chart={{ labels: { download: 'Save image' } }} />)
    expect(screen.getByRole('button', { name: 'Save image' })).toBeInTheDocument()
  })

  it('leaves the button out when the host says so', () => {
    render(<ChatMessage message={chartAnswer} chart={{ download: false }} />)
    expect(screen.queryByRole('button', { name: 'Download chart as PNG' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy chart source' })).toBeInTheDocument()
  })
})

describe('ChatMessage failure', () => {
  const failed: Message = {
    ...answer,
    content: '',
    error: { message: 'The connection dropped.' },
    trace: { status: 'failed', startedAt: 0, ms: 900, steps: [] },
  }

  it('says the turn stopped, and why', () => {
    render(<ChatMessage message={failed} />)
    expect(screen.getByRole('alert')).toHaveTextContent('The connection dropped.')
  })

  it('retries the turn, and holds the button while another is in flight', async () => {
    const onRetry = vi.fn()
    const { rerender } = render(<ChatMessage message={failed} onRetry={onRetry} />)
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledWith(1)
    rerender(<ChatMessage message={failed} onRetry={onRetry} busy />)
    expect(screen.getByRole('button', { name: 'Retry' })).toBeDisabled()
  })

  it('offers no Retry when it cannot', () => {
    render(<ChatMessage message={failed} />)
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })
})

describe('ChatMessage reasoning wording', () => {
  const thought: Message = { ...answer, thinking: 'Weighing it', thinkingSec: 3 }

  it('says "Thought for 3s" unless told otherwise', () => {
    render(<ChatMessage message={thought} />)
    expect(screen.getByRole('button', { name: 'Thought for 3s' })).toBeInTheDocument()
  })

  it('hands its thinkingLabels to the reasoning block', () => {
    const { rerender } = render(
      <ChatMessage
        message={thought}
        thinkingLabels={{ thought: (seconds) => `Reasoned for ${seconds}s` }}
      />,
    )
    expect(screen.getByRole('button', { name: 'Reasoned for 3s' })).toBeInTheDocument()
    rerender(
      <ChatMessage
        message={{ ...thought, thinkingActive: true, thinkingSec: undefined }}
        thinkingLabels={{ thinking: 'Working on it…' }}
      />,
    )
    expect(screen.getByRole('button', { name: 'Working on it…' })).toBeInTheDocument()
  })
})

describe('ChatMessage citations', () => {
  const cited: Message = {
    ...answer,
    content: 'Renewals need two approvals [1].',
    sources: SOURCES,
    highlights: [{ referenceNumber: 1, sections: [{ idx: 0, start: 0, end: 8 }] }],
  }

  it('opens a reference from a marker, or a source pill, handing over the sources and highlights', async () => {
    const onCite = vi.fn()
    render(
      <CitationsProvider value={onCite}>
        <ChatMessage message={cited} />
      </CitationsProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Open reference 1' }))
    expect(onCite).toHaveBeenLastCalledWith(SOURCES, 1, cited.highlights)
    await userEvent.click(screen.getByRole('button', { name: /Pricing/ }))
    expect(onCite).toHaveBeenLastCalledWith(SOURCES, 2, cited.highlights)
  })

  it('puts no label over the sources unless one is asked for', () => {
    render(<ChatMessage message={cited} />)
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.queryByText('Citations:')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('labels the sources "Citations:" for an empty sourcesLabel', () => {
    render(<ChatMessage message={cited} sourcesLabel={{}} />)
    expect(screen.getByRole('group', { name: 'Citations:' })).toBeInTheDocument()
  })

  it('passes its own label to the sources: text, icon, weight and size', () => {
    render(
      <ChatMessage
        message={cited}
        sourcesLabel={{
          text: 'References',
          icon: <svg data-testid="mine" />,
          bold: true,
          size: 'lg',
        }}
      />,
    )
    const group = screen.getByRole('group', { name: 'References' })
    expect(within(group).getByTestId('mine')).toBeInTheDocument()
    const label = screen.getByText('References').parentElement
    expect(label).toHaveClass('font-bold', 'text-sm')
  })

  it('leaves the label row out for null, with the sources still there', () => {
    render(<ChatMessage message={cited} sourcesLabel={null} />)
    expect(screen.queryByRole('group', { name: /Citations/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('shows the sources only once the answer has finished', () => {
    const { rerender } = render(<ChatMessage message={{ ...cited, streaming: true }} />)
    expect(screen.queryByRole('button', { name: /Pricing/ })).not.toBeInTheDocument()
    rerender(<ChatMessage message={cited} />)
    expect(screen.getByRole('button', { name: /Pricing/ })).toBeInTheDocument()
  })

  it('shows no sources for an answer with none, or an empty list', () => {
    const { rerender } = render(<ChatMessage message={answer} showSourceTip />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    rerender(<ChatMessage message={{ ...answer, sources: [] }} showSourceTip />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('explains citations once, on the message it is asked to, until dismissed', async () => {
    const { rerender } = render(<ChatMessage message={cited} showSourceTip />)
    const tip = screen.getByRole('note')
    expect(tip).toHaveTextContent('Numbered citations like [1]')
    await userEvent.click(within(tip).getByRole('button', { name: 'Dismiss tip' }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    rerender(<ChatMessage message={{ ...cited, id: 9 }} showSourceTip />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('does not explain them on a message it was not asked about, or while it streams', () => {
    const { rerender } = render(<ChatMessage message={cited} />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    rerender(<ChatMessage message={{ ...cited, streaming: true }} showSourceTip />)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('counts opening a citation as having learned it, so the tip goes', async () => {
    render(
      <CitationsProvider value={() => {}}>
        <ChatMessage message={cited} showSourceTip />
      </CitationsProvider>,
    )
    expect(screen.getByRole('note')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Pricing/ }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
})

describe('ChatMessage follow-ups', () => {
  const followed: Message = { ...answer, followups: ['Show sources', 'Draft a reply'] }

  it('offers them under the latest answer, and asks the one picked', async () => {
    const onFollowup = vi.fn()
    render(<ChatMessage message={followed} onFollowup={onFollowup} />)
    await userEvent.click(screen.getByRole('button', { name: 'Draft a reply' }))
    expect(onFollowup).toHaveBeenCalledWith('Draft a reply')
  })

  it('holds them while another turn runs', () => {
    render(<ChatMessage message={followed} onFollowup={() => {}} busy />)
    expect(screen.getByRole('button', { name: 'Show sources' })).toBeDisabled()
  })

  it('offers none without a handler, while streaming, or when there are none', () => {
    const { rerender } = render(<ChatMessage message={followed} />)
    expect(screen.queryByRole('list', { name: 'Suggested follow-ups' })).not.toBeInTheDocument()
    rerender(<ChatMessage message={{ ...followed, streaming: true }} onFollowup={() => {}} />)
    expect(screen.queryByRole('list', { name: 'Suggested follow-ups' })).not.toBeInTheDocument()
    rerender(<ChatMessage message={{ ...followed, followups: [] }} onFollowup={() => {}} />)
    expect(screen.queryByRole('list', { name: 'Suggested follow-ups' })).not.toBeInTheDocument()
  })
})

describe('ChatMessage, while the turn waits for its first event', () => {
  // What useChat adds the moment a question is sent.
  const opening: Message = {
    id: 3,
    role: 'assistant',
    content: '',
    thinking: '',
    thinkingActive: true,
  }
  // The copy button has a status region of its own; the line is the paragraph.
  const pending = () => screen.queryAllByRole('status').find((el) => el.tagName === 'P') ?? null
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('says it is working on it, once the turn has been quiet for a moment', () => {
    render(<ChatMessage message={opening} />)
    expect(pending()).toBeEmptyDOMElement()
    wait(200)
    expect(pending()).toHaveTextContent('Working on it…')
  })

  it('waits on `awaiting` when the host sets it, even with reasoning switched off', () => {
    // The feature gate strips thinkingActive when reasoning is off.
    const gated: Message = { id: 3, role: 'assistant', content: '' }
    render(<ChatMessage message={gated} awaiting />)
    wait(200)
    expect(pending()).toHaveTextContent('Working on it…')
  })

  it('does not wait when `awaiting` says not, whatever the message looks like', () => {
    render(<ChatMessage message={opening} awaiting={false} />)
    expect(pending()).not.toBeInTheDocument()
  })

  it('does not wait for a message that is simply empty', () => {
    render(<ChatMessage message={{ id: 3, role: 'assistant', content: '' }} />)
    expect(pending()).not.toBeInTheDocument()
  })

  it.each([
    ['words', { content: 'Hello' }],
    ['reasoning', { thinking: 'Weighing it' }],
    ['a tool call', { tools: [{ toolCallId: 't1', name: 'search', status: 'started' as const }] }],
    ['an error', { error: { message: 'Down' } }],
    ['a stop', { stopped: true }],
  ])('is over once %s has come back', (_name, arrived) => {
    const { rerender } = render(<ChatMessage message={opening} />)
    wait(200)
    expect(pending()).toBeInTheDocument()
    rerender(<ChatMessage message={{ ...opening, ...arrived }} awaiting />)
    expect(pending()).not.toBeInTheDocument()
  })

  it('shows a streaming surface in place of the pending line and preserves its input as text arrives', () => {
    const renderAssistantSurface = () => <input aria-label="Order name" />
    const { container, rerender } = render(
      <ChatMessage message={opening} awaiting renderAssistantSurface={renderAssistantSurface} />,
    )
    wait(200)
    expect(pending()).toHaveTextContent('Working on it…')

    const withSurface: Message = {
      ...opening,
      thinkingActive: false,
      streaming: true,
      surfaceReferences: [{ surfaceId: 'order-form' }],
    }
    rerender(
      <ChatMessage
        message={withSurface}
        awaiting
        renderAssistantSurface={renderAssistantSurface}
      />,
    )
    const input = screen.getByRole('textbox', { name: 'Order name' })
    expect(pending()).not.toBeInTheDocument()
    expect(container.querySelector('[data-avatar]')).toHaveAttribute('data-state', 'talking')
    fireEvent.change(input, { target: { value: 'December order' } })

    rerender(
      <ChatMessage
        message={{ ...withSurface, content: 'Fill in your order name.' }}
        awaiting
        renderAssistantSurface={renderAssistantSurface}
      />,
    )
    expect(screen.getByRole('textbox', { name: 'Order name' })).toBe(input)
    expect(input).toHaveValue('December order')
    expect(screen.getByText('Fill in your order name.')).toBeInTheDocument()
  })

  it('hands over to the reasoning toggle when the first thinking arrives', () => {
    const { rerender } = render(<ChatMessage message={opening} />)
    wait(5_000)
    expect(pending()).toHaveTextContent('Still working on it…')
    rerender(<ChatMessage message={{ ...opening, thinking: 'Reading the policy' }} />)
    expect(pending()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Thinking…' })).toBeInTheDocument()
  })

  it('says your own words, and your own steps', () => {
    render(
      <ChatMessage
        message={opening}
        pendingLabel={[{ text: 'Looking…' }, { after: 2, text: 'Still looking…' }]}
      />,
    )
    wait(200)
    expect(pending()).toHaveTextContent('Looking…')
    wait(1_800)
    expect(pending()).toHaveTextContent('Still looking…')
  })

  it('says nothing for a null pendingLabel', () => {
    render(<ChatMessage message={opening} pendingLabel={null} />)
    wait(60_000)
    expect(pending()).not.toBeInTheDocument()
  })

  it('is never on a question', () => {
    render(<ChatMessage message={user()} awaiting />)
    expect(pending()).not.toBeInTheDocument()
  })
})

describe('ChatMessage, host-rendered surfaces', () => {
  it.each([
    { mode: 'without a renderer', renderer: undefined },
    { mode: 'when the renderer returns null', renderer: () => null },
    { mode: 'when the renderer returns false', renderer: () => false },
  ])('keeps the Markdown $mode', ({ renderer }) => {
    const message: Message = { ...answer, surfaceReferences: [{ surfaceId: 'report' }] }
    render(<ChatMessage message={message} renderAssistantSurface={renderer} />)
    expect(screen.getByText(answer.content)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy response' })).toBeInTheDocument()
  })

  it('calls the renderer only for assistant messages with references', () => {
    const references = [{ surfaceId: 'report' }]
    const renderAssistantSurface = vi.fn(() => <div>Report surface</div>)
    const { rerender } = render(
      <ChatMessage message={answer} renderAssistantSurface={renderAssistantSurface} />,
    )
    rerender(
      <ChatMessage
        message={user({ surfaceReferences: references })}
        renderAssistantSurface={renderAssistantSurface}
      />,
    )
    rerender(
      <ChatMessage
        message={{ ...answer, surfaceReferences: [] }}
        renderAssistantSurface={renderAssistantSurface}
      />,
    )
    expect(renderAssistantSurface).not.toHaveBeenCalled()

    const withReferences = { ...answer, surfaceReferences: references }
    rerender(
      <ChatMessage message={withReferences} renderAssistantSurface={renderAssistantSurface} />,
    )
    expect(renderAssistantSurface).toHaveBeenCalledWith(withReferences)
    expect(screen.getByText('Report surface')).toBeInTheDocument()
  })
})

describe('ChatMessage, your own words', () => {
  const cited: Message = { ...answer, sources: SOURCES }

  it('says the note under a stopped reply in your words', () => {
    const { rerender } = render(<ChatMessage message={{ ...answer, stopped: true }} />)
    expect(screen.getByText('Stopped')).toBeInTheDocument()
    rerender(
      <ChatMessage
        message={{ ...answer, stopped: true }}
        messageLabels={{ stopped: 'You stopped this reply' }}
      />,
    )
    expect(screen.getByText('You stopped this reply')).toBeInTheDocument()
    expect(screen.queryByText('Stopped')).not.toBeInTheDocument()
  })

  it('names the copy action under a question in your words', () => {
    render(<ChatMessage message={user()} messageLabels={{ copyQuestion: 'Copy what I asked' }} />)
    expect(screen.getByRole('button', { name: 'Copy what I asked' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy question' })).not.toBeInTheDocument()
  })

  it('names and explains each action under a reply in your words', () => {
    render(
      <ChatMessage
        message={answer}
        messageLabels={{
          copyResponse: 'Copy answer',
          regenerate: 'Ask again',
          regenerateTip: 'Try again',
          goodResponse: 'Helpful',
          poorResponse: 'Not helpful',
        }}
        onRegenerate={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Copy answer' })).toBeInTheDocument()
    const again = screen.getByRole('button', { name: 'Ask again' })
    expect(again).toHaveAttribute('title', 'Try again')
    const good = screen.getByRole('button', { name: 'Helpful' })
    expect(good).toHaveAttribute('title', 'Helpful')
    const poor = screen.getByRole('button', { name: 'Not helpful' })
    expect(poor).toHaveAttribute('title', 'Not helpful')
    expect(screen.queryByRole('button', { name: 'Regenerate response' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Good response' })).not.toBeInTheDocument()
  })

  it('keeps the library wording for whatever is left out', () => {
    render(
      <ChatMessage
        message={answer}
        messageLabels={{ goodResponse: 'Helpful' }}
        onRegenerate={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Helpful' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy response' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerate response' })).toHaveAttribute(
      'title',
      'Regenerate',
    )
    expect(screen.getByRole('button', { name: 'Poor response' })).toBeInTheDocument()
  })

  it('says the citation tip in your words, given the first source’s number', () => {
    render(
      <ChatMessage
        message={cited}
        showSourceTip
        messageLabels={{ sourceTip: (id) => `Tap [${id}] to read the source.` }}
      />,
    )
    expect(screen.getByRole('note')).toHaveTextContent('Tap [1] to read the source.')
    expect(screen.queryByText(/Numbered citations/)).not.toBeInTheDocument()
  })

  it('says a running tool call in your words', () => {
    const calling: Message = {
      id: 3,
      role: 'assistant',
      content: '',
      tools: [{ toolCallId: 't1', name: 'search_docs', status: 'started' }],
    }
    render(
      <ChatMessage message={calling} toolLabels={{ running: (name) => `Searching ${name}…` }} />,
    )
    expect(screen.getByText('Searching search_docs…')).toBeInTheDocument()
  })

  it('says a failed turn’s verdict and its retry button in your words', async () => {
    const onRetry = vi.fn()
    const failed: Message = {
      id: 3,
      role: 'assistant',
      content: '',
      error: { message: 'The server is down.' },
      trace: { status: 'failed', startedAt: 0, ms: 900, steps: [] },
    }
    render(
      <ChatMessage
        message={failed}
        onRetry={onRetry}
        traceLabels={{ couldNotAnswer: 'No answer this time.', retry: 'Try again' }}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('No answer this time.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledWith(3)
  })

  it('says the trace under an answer in your words, on the handle and in the panel', async () => {
    const recovered: Message = {
      ...answer,
      trace: { status: 'recovered', startedAt: 0, ms: 6_200, steps: [] },
    }
    render(
      <ChatMessage
        message={recovered}
        traceLabels={{
          recovered: (time) => `${time}, after a hiccup`,
          answered: (time) => `Done in ${time}`,
        }}
      />,
    )
    const handle = screen.getByRole('button', { name: '6.2s, after a hiccup' })
    await userEvent.click(handle)
    expect(screen.getByText('Done in 6.2s')).toBeInTheDocument()
  })
})

describe('ChatMessage copy', () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  beforeEach(() => {
    writeText.mockClear()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  })
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  const cited: Message = {
    id: 2,
    role: 'assistant',
    content: 'Refunds take five days [1].',
    sources: [{ id: 1, title: 'Refund policy', markdown: '' }],
  }
  const choose = (item: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Copy response' }))
    fireEvent.click(screen.getByRole('menuitem', { name: item }))
  }

  it('offers a cited answer with its sources listed', () => {
    render(<ChatMessage message={cited} />)
    choose('Copy with citations')
    expect(writeText).toHaveBeenCalledWith(
      'Refunds take five days [1].\n\nSources:\n[1] Refund policy',
    )
  })

  it('offers it without the numbers', () => {
    render(<ChatMessage message={cited} />)
    choose('Copy without citations')
    expect(writeText).toHaveBeenCalledWith('Refunds take five days.')
  })

  it('takes your words for the two choices and the heading', () => {
    render(
      <ChatMessage
        message={cited}
        messageLabels={{ copyWithCitations: 'Cited', copiedSourcesHeading: 'From:' }}
      />,
    )
    choose('Cited')
    expect(writeText).toHaveBeenCalledWith(
      'Refunds take five days [1].\n\nFrom:\n[1] Refund policy',
    )
  })

  it('copies an answer without sources at once', () => {
    render(<ChatMessage message={{ ...cited, sources: undefined }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy response' }))
    expect(screen.queryByRole('menu')).toBeNull()
    expect(writeText).toHaveBeenCalledWith(cited.content)
  })
})

describe('ChatMessage feedback', () => {
  const rated: Message = { id: 2, serverId: 'resp_1', role: 'assistant', content: 'Five days.' }
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  it('hands over the answer’s id, the question, the answer and the vote', () => {
    const onFeedback = vi.fn()
    render(<ChatMessage message={rated} question="How long?" onFeedback={onFeedback} />)
    press('Good response')
    expect(onFeedback).toHaveBeenCalledExactlyOnceWith({
      serverId: 'resp_1',
      vote: 'up',
      question: 'How long?',
      answer: 'Five days.',
    })
  })

  it('reports a change of mind, and a vote taken back', () => {
    const onFeedback = vi.fn()
    render(<ChatMessage message={rated} onFeedback={onFeedback} />)
    press('Good response')
    press('Poor response')
    press('Poor response')
    expect(onFeedback.mock.calls.map(([sent]) => sent.vote)).toEqual(['up', 'down', null])
  })

  it('still reports an answer the backend gave no id', () => {
    const onFeedback = vi.fn()
    render(<ChatMessage message={{ ...rated, serverId: undefined }} onFeedback={onFeedback} />)
    press('Poor response')
    expect(onFeedback.mock.calls[0][0].serverId).toBeUndefined()
  })

  const pressed = (name: string) =>
    screen.getByRole('button', { name }).getAttribute('aria-pressed')

  it('opens with the thumb on record already pressed', () => {
    render(<ChatMessage message={{ ...rated, vote: 'down' }} />)
    expect(pressed('Poor response')).toBe('true')
    expect(pressed('Good response')).toBe('false')
  })

  it('opens with neither thumb pressed when there is no record, or a taken-back one', () => {
    const { rerender } = render(<ChatMessage message={rated} />)
    expect(pressed('Good response')).toBe('false')
    rerender(<ChatMessage message={{ ...rated, vote: null }} />)
    expect(pressed('Good response')).toBe('false')
    expect(pressed('Poor response')).toBe('false')
  })

  it('shows a thumb pressed at once, and takes a recorded one back on a press', () => {
    const onFeedback = vi.fn()
    render(<ChatMessage message={{ ...rated, vote: 'up' }} onFeedback={onFeedback} />)
    press('Poor response')
    expect(pressed('Poor response')).toBe('true')
    expect(pressed('Good response')).toBe('false')
    press('Poor response')
    expect(pressed('Poor response')).toBe('false')
    expect(onFeedback.mock.calls.map(([sent]) => sent.vote)).toEqual(['down', null])
  })

  it('follows the record when the host changes it, so a cancelled dialog can lift a thumb', () => {
    const { rerender } = render(<ChatMessage message={rated} onFeedback={() => {}} />)
    press('Poor response')
    expect(pressed('Poor response')).toBe('true')
    rerender(<ChatMessage message={{ ...rated, vote: null }} onFeedback={() => {}} />)
    expect(pressed('Poor response')).toBe('false')
    rerender(<ChatMessage message={{ ...rated, vote: 'up' }} onFeedback={() => {}} />)
    expect(pressed('Good response')).toBe('true')
  })

  it('does not carry a local vote to a different message', () => {
    const { rerender } = render(<ChatMessage message={rated} />)
    press('Good response')
    rerender(
      <ChatMessage
        message={{ ...rated, id: 3, serverId: 'different', content: 'Another answer' }}
      />,
    )
    expect(pressed('Good response')).toBe('false')
    expect(pressed('Poor response')).toBe('false')
  })

  it('keeps what the reader pressed while the record says nothing new', () => {
    const { rerender } = render(<ChatMessage message={rated} />)
    press('Good response')
    rerender(<ChatMessage message={{ ...rated, content: 'Five days, as of Monday.' }} />)
    expect(pressed('Good response')).toBe('true')
  })
})

describe('ChatMessage, with sources that were read but not cited', () => {
  const read: Source = { id: 3, title: 'Old policy', markdown: 'One approval.', used: false }
  const all = [...SOURCES, read]
  const cited: Message = { ...answer, content: 'Two approvals [1].', sources: all }

  it('lists only the cited ones under the answer, and hands the panel all of them', async () => {
    const onCite = vi.fn()
    render(
      <CitationsProvider value={onCite}>
        <ChatMessage message={cited} />
      </CitationsProvider>,
    )
    expect(screen.queryByRole('button', { name: /Old policy/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Pricing/ }))
    expect(onCite).toHaveBeenLastCalledWith(all, 2, undefined)
  })

  it('has no pills, tip or choice of copy when nothing is cited', () => {
    render(<ChatMessage message={{ ...cited, sources: [read] }} showSourceTip />)
    expect(screen.queryByRole('button', { name: /Old policy/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy response' })).not.toHaveAttribute(
      'aria-haspopup',
    )
  })

  it('leaves them out of a copy with citations', () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    render(<ChatMessage message={cited} />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy response' }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy with citations' }))
    expect(writeText).toHaveBeenCalledWith(
      'Two approvals [1].\n\nSources:\n[1] Policy\n[2] Pricing',
    )
    Reflect.deleteProperty(navigator, 'clipboard')
  })
})
