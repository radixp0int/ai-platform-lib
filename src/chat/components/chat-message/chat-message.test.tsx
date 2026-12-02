import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
    render(<ChatMessage message={answer} />)
    for (const name of ['Copy response', 'Regenerate response', 'Good response', 'Poor response']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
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
    expect(screen.getByText('Stopped')).toHaveClass('text-[11px]')
  })

  it('takes the quote style it is given', () => {
    const { container } = render(
      <ChatMessage message={{ ...answer, content: '> quoted' }} quote={{ quoteTint: true }} />,
    )
    expect(container.querySelector('blockquote')).toHaveClass('bg-quote-tint')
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
