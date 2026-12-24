import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SuggestedQuestions } from './suggested-questions'

const SUGGESTIONS = [
  { text: 'What changed this week?', reason: 'New this week' },
  { text: 'Which contracts renew soon?' },
  { text: 'Who owns the audit?', reason: 'Popular in your org' },
  { text: 'Show open risks' },
  { text: 'A fifth one' },
]

describe('SuggestedQuestions', () => {
  it('shows nothing when there are no suggestions', () => {
    const { container } = render(<SuggestedQuestions suggestions={[]} onSelect={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the first four under a heading, and asks the one picked', async () => {
    const onPick = vi.fn()
    render(<SuggestedQuestions suggestions={SUGGESTIONS} onSelect={onPick} />)
    expect(screen.getByRole('heading', { name: 'Suggested for today' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(4)
    await userEvent.click(screen.getByRole('button', { name: /Who owns the audit/ }))
    expect(onPick).toHaveBeenCalledWith('Who owns the audit?')
  })

  it('takes another limit', () => {
    render(<SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} limit={2} />)
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('shows the reason beside a question that has one, and not in the compact size', () => {
    const { rerender } = render(
      <SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} />,
    )
    expect(screen.getByText('New this week')).toBeInTheDocument()
    rerender(<SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} compact />)
    expect(screen.queryByText('New this week')).not.toBeInTheDocument()
  })

  it('marks the row being typed into the composer', () => {
    render(<SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} activeIndex={1} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons[1]).toHaveAttribute('data-active', 'true')
    expect(buttons[0]).not.toHaveAttribute('data-active')
    expect(screen.getByText('Which contracts renew soon?')).toHaveClass('text-brand-fg')
  })

  it('sizes its rows to the density', () => {
    const { rerender } = render(
      <SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} />,
    )
    expect(screen.getAllByRole('button')[0]).toHaveClass('py-3')
    rerender(<SuggestedQuestions suggestions={SUGGESTIONS} onSelect={() => {}} compact />)
    expect(screen.getAllByRole('button')[0]).toHaveClass('py-2.5')
  })
})

describe('SuggestedQuestions, your own words', () => {
  it('heads the list with your heading', () => {
    render(
      <SuggestedQuestions
        suggestions={SUGGESTIONS}
        onSelect={() => {}}
        labels={{ heading: 'Try asking' }}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Try asking' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Suggested for today' })).not.toBeInTheDocument()
  })

  it('keeps the library heading when the labels leave it out', () => {
    render(
      <SuggestedQuestions
        suggestions={SUGGESTIONS}
        onSelect={() => {}}
        labels={{ menuHint: 'x' }}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Suggested for today' })).toBeInTheDocument()
  })
})
