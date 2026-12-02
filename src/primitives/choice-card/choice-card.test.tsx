import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChoiceCard } from './choice-card'

const base = { name: 'plan', checked: false, onChange: () => {}, label: 'Team' }

describe('ChoiceCard', () => {
  it('is a radio named by its label', () => {
    render(<ChoiceCard {...base} type="radio" />)
    expect(screen.getByRole('radio', { name: 'Team' })).toBeInTheDocument()
    expect(screen.getByRole('radio')).toHaveAttribute('name', 'plan')
  })

  it('can be a checkbox, with a tick drawn inside', () => {
    const { container, rerender } = render(<ChoiceCard {...base} type="checkbox" />)
    expect(screen.getByRole('checkbox', { name: 'Team' })).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
    rerender(<ChoiceCard {...base} type="radio" />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('reports a choice', async () => {
    const onChange = vi.fn()
    render(<ChoiceCard {...base} type="radio" onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio'))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('shows its state', () => {
    const { rerender } = render(<ChoiceCard {...base} type="radio" />)
    expect(screen.getByRole('radio')).not.toBeChecked()
    expect(screen.getByText('Team')).toHaveClass('text-ink-strong')
    rerender(<ChoiceCard {...base} type="radio" checked />)
    expect(screen.getByRole('radio')).toBeChecked()
    expect(screen.getByText('Team')).toHaveClass('text-brand-fg')
  })

  it('describes itself, keeping any description the caller gave', () => {
    const { rerender } = render(<ChoiceCard {...base} type="radio" description="Up to 10 seats" />)
    expect(screen.getByRole('radio')).toHaveAccessibleDescription('Up to 10 seats')
    rerender(
      <>
        <p id="note">Billed monthly</p>
        <ChoiceCard {...base} type="radio" description="Up to 10 seats" aria-describedby="note" />
      </>,
    )
    expect(screen.getByRole('radio')).toHaveAccessibleDescription('Billed monthly Up to 10 seats')
  })

  it('has no description to point at without one', () => {
    render(<ChoiceCard {...base} type="radio" />)
    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-describedby')
  })

  it('takes another name from aria-labelledby', () => {
    render(
      <>
        <span id="other">Other name</span>
        <ChoiceCard {...base} type="radio" aria-labelledby="other" />
      </>,
    )
    expect(screen.getByRole('radio', { name: 'Other name' })).toBeInTheDocument()
  })

  it('draws an icon above the label, tinted when chosen', () => {
    const { rerender } = render(
      <ChoiceCard {...base} type="radio" icon={<svg data-testid="art" />} />,
    )
    expect(screen.getByTestId('art').parentElement).toHaveClass('text-ink-soft')
    rerender(<ChoiceCard {...base} type="radio" checked icon={<svg data-testid="art" />} />)
    expect(screen.getByTestId('art').parentElement).toHaveClass('text-brand-fg')
  })

  it('cannot be chosen when disabled', async () => {
    const onChange = vi.fn()
    const { container } = render(
      <ChoiceCard {...base} type="radio" disabled onChange={onChange} className="mine" />,
    )
    await userEvent.click(screen.getByRole('radio'))
    expect(onChange).not.toHaveBeenCalled()
    expect(container.firstElementChild).toHaveClass('cursor-not-allowed', 'mine')
  })

  it('hands its input to a ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<ChoiceCard {...base} type="radio" ref={ref} />)
    expect(ref.current).toBe(screen.getByRole('radio'))
  })
})
