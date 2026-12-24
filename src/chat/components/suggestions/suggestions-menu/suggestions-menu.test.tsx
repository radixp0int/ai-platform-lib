import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SuggestionsMenu } from './suggestions-menu'

const SUGGESTIONS = [
  { text: 'What changed this week?', reason: 'New this week' },
  { text: 'Which contracts renew soon?' },
]
const setup = (props: Partial<Parameters<typeof SuggestionsMenu>[0]> = {}) =>
  render(
    <SuggestionsMenu
      suggestions={SUGGESTIONS}
      onSelect={() => {}}
      typeahead={false}
      onTypeaheadChange={() => {}}
      compact={false}
      {...props}
    />,
  )
const trigger = () => screen.getByRole('button', { name: /Suggested questions/ })
const open = () => userEvent.click(trigger())

describe('SuggestionsMenu', () => {
  it('is a closed button until it is pressed, and then a dialog of today’s questions', async () => {
    setup()
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await open()
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('dialog', { name: 'Suggested questions for today' }),
    ).toBeInTheDocument()
    expect(trigger()).toHaveAttribute('aria-controls', screen.getByRole('dialog').id)
  })

  it('closes on a second press', async () => {
    setup()
    await open()
    await open()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('numbers each question and shows its reason when it has one', async () => {
    setup()
    await open()
    expect(screen.getByText('New this week')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('puts the question picked in the draft and closes', async () => {
    const onPick = vi.fn()
    setup({ onSelect: onPick })
    await open()
    await userEvent.click(screen.getByRole('button', { name: /Which contracts renew soon/ }))
    expect(onPick).toHaveBeenCalledWith('Which contracts renew soon?')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('says so when there are no suggestions yet', async () => {
    setup({ suggestions: [] })
    await open()
    expect(screen.getByText('No suggestions yet today.')).toBeInTheDocument()
  })

  it('offers a queue button on each row only when it can queue', async () => {
    const onQueue = vi.fn()
    const { unmount } = setup()
    await open()
    expect(screen.queryByRole('button', { name: /Add .* to the queue/ })).not.toBeInTheDocument()
    unmount()
    setup({ onQueue })
    await open()
    await userEvent.click(
      screen.getByRole('button', { name: 'Add “What changed this week?” to the queue' }),
    )
    expect(onQueue).toHaveBeenCalledWith('What changed this week?')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('has a switch for suggest-as-you-type, and reports it', async () => {
    const onTypeaheadChange = vi.fn()
    setup({ onTypeaheadChange })
    await open()
    const toggle = screen.getByRole('switch', { name: /Suggest as I type/ })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(toggle)
    expect(onTypeaheadChange).toHaveBeenCalledWith(true)
  })

  it('says on the trigger when suggest-as-you-type is on', async () => {
    setup({ typeahead: true })
    expect(
      screen.getByRole('button', { name: 'Suggested questions (suggest as I type is on)' }),
    ).toBeInTheDocument()
    await open()
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  })

  it('closes on Escape, giving focus back to its button', async () => {
    setup()
    await open()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger()).toHaveFocus()
  })

  it('leaves other keys alone, and Escape while it is shut', async () => {
    setup()
    fireEvent.keyDown(trigger(), { key: 'Escape' })
    await open()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'a' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('closes on a press outside, but not on one inside', async () => {
    setup()
    await open()
    fireEvent.mouseDown(screen.getByRole('dialog'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('narrows and drops its explanation in the compact size, and can open downward', async () => {
    const { container, rerender } = setup()
    await open()
    expect(screen.getByText(/refreshed each morning/)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveClass('bottom-full', 'w-96')
    rerender(
      <SuggestionsMenu
        suggestions={SUGGESTIONS}
        onSelect={() => {}}
        typeahead={false}
        onTypeaheadChange={() => {}}
        compact
        placement="down"
      />,
    )
    expect(screen.queryByText(/refreshed each morning/)).not.toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveClass('top-full', 'w-72')
    expect(container.querySelector('label')).toHaveTextContent(
      'Shown above the box while you write',
    )
  })
})

describe('SuggestionsMenu, your own words', () => {
  const labels = {
    heading: 'Popular right now',
    menuName: 'Popular questions',
    menuHint: 'What people in your team ask most',
    menuEmpty: 'Nothing popular yet.',
  }

  it('names the dialog, heads it and explains it in your words', async () => {
    setup({ labels })
    await open()
    expect(screen.getByRole('dialog', { name: 'Popular questions' })).toBeInTheDocument()
    expect(screen.getByText('Popular right now')).toBeInTheDocument()
    expect(screen.getByText('What people in your team ask most')).toBeInTheDocument()
    expect(screen.queryByText('Suggested for today')).not.toBeInTheDocument()
    expect(screen.queryByText(/refreshed each morning/)).not.toBeInTheDocument()
  })

  it('says it has nothing in your words', async () => {
    setup({ labels, suggestions: [] })
    await open()
    expect(screen.getByText('Nothing popular yet.')).toBeInTheDocument()
    expect(screen.queryByText('No suggestions yet today.')).not.toBeInTheDocument()
  })

  it('keeps the library wording for whatever is left out', async () => {
    setup({ labels: { heading: 'Popular right now' } })
    await open()
    expect(screen.getByText('Popular right now')).toBeInTheDocument()
    expect(
      screen.getByRole('dialog', { name: 'Suggested questions for today' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/refreshed each morning/)).toBeInTheDocument()
  })
})
