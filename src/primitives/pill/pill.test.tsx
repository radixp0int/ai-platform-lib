import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pill } from './pill'

const pill = (container: HTMLElement) => container.firstElementChild as HTMLElement

const SOFT = {
  brand: 'bg-chip',
  neutral: 'bg-ink-soft/12',
  success: 'bg-success-surface',
  warning: 'bg-warning-surface',
  danger: 'bg-danger/12',
  green: 'bg-pill-green-surface',
  orange: 'bg-pill-orange-surface',
  yellow: 'bg-pill-yellow-surface',
  red: 'bg-pill-red-surface',
} as const
const OUTLINE = {
  brand: 'border-chip-fg/40',
  neutral: 'border-ink-soft/35',
  success: 'border-success-line',
  warning: 'border-warning-line',
  danger: 'border-danger/40',
  green: 'border-pill-green-line',
  orange: 'border-pill-orange-line',
  yellow: 'border-pill-yellow-line',
  red: 'border-pill-red-line',
} as const
const DOT = {
  brand: 'bg-chip-fg',
  neutral: 'bg-ink-soft',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger-fg',
  green: 'bg-pill-green-fg',
  orange: 'bg-pill-orange-fg',
  yellow: 'bg-pill-yellow-fg',
  red: 'bg-pill-red-fg',
} as const

describe('Pill', () => {
  it('is a soft, neutral, medium span with its label', () => {
    const { container } = render(<Pill>Active</Pill>)
    expect(pill(container).tagName).toBe('SPAN')
    expect(pill(container)).toHaveClass('bg-ink-soft/12', 'h-8')
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it.each(Object.entries(SOFT))('draws the soft %s tone', (tone, cls) => {
    const { container } = render(<Pill tone={tone as keyof typeof SOFT}>Label</Pill>)
    expect(pill(container)).toHaveClass(cls)
  })

  it.each(Object.entries(OUTLINE))('draws the outline %s tone', (tone, cls) => {
    const { container } = render(
      <Pill tone={tone as keyof typeof OUTLINE} variant="outline">
        Label
      </Pill>,
    )
    expect(pill(container)).toHaveClass(cls)
  })

  it.each(Object.entries(DOT))('draws a dot in the %s tone', (tone, cls) => {
    const { container } = render(
      <Pill tone={tone as keyof typeof DOT} dot>
        Label
      </Pill>,
    )
    expect(container.querySelector('span[aria-hidden="true"]')).toHaveClass(cls)
  })

  it.each([
    ['sm', 'h-6'],
    ['md', 'h-8'],
    ['lg', 'h-9'],
  ] as const)('has a %s size', (size, cls) => {
    const { container } = render(<Pill size={size}>Label</Pill>)
    expect(pill(container)).toHaveClass(cls)
  })

  it('shows a leading icon and an avatar, and leaves out what is not given', () => {
    const { container, rerender } = render(
      <Pill icon={<svg data-testid="icon" />} avatar={<i data-testid="face" />}>
        Ada
      </Pill>,
    )
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByTestId('face')).toBeInTheDocument()
    rerender(<Pill>Ada</Pill>)
    expect(pill(container).children).toHaveLength(1)
  })

  it('takes a class and attributes', () => {
    const { container } = render(
      <Pill className="mine" title="Status">
        Active
      </Pill>,
    )
    expect(pill(container)).toHaveClass('mine')
    expect(pill(container)).toHaveAttribute('title', 'Status')
  })
})

describe('Pill as a button', () => {
  it('becomes one when it has an onClick', async () => {
    const onClick = vi.fn()
    render(<Pill onClick={onClick}>Filter</Pill>)
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button')).toHaveClass('cursor-pointer')
  })
})

describe('Pill dismiss', () => {
  it('has a dismiss button when given onRemove, named after a text label', async () => {
    const onRemove = vi.fn()
    render(<Pill onRemove={onRemove}>Finance</Pill>)
    await userEvent.click(screen.getByRole('button', { name: 'Remove Finance' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })

  it('names it after a number, or a run of text', () => {
    const { rerender } = render(<Pill onRemove={() => {}}>{42}</Pill>)
    expect(screen.getByRole('button', { name: 'Remove 42' })).toBeInTheDocument()
    rerender(<Pill onRemove={() => {}}>{['Team', ' ', 'Alpha']}</Pill>)
    expect(screen.getByRole('button', { name: 'Remove Team Alpha' })).toBeInTheDocument()
  })

  it('falls back to “Remove pill” when its children are not text', () => {
    const { rerender } = render(
      <Pill onRemove={() => {}}>
        <b>Bold</b>
      </Pill>,
    )
    expect(screen.getByRole('button', { name: 'Remove pill' })).toBeInTheDocument()
    rerender(<Pill onRemove={() => {}}>{[]}</Pill>)
    expect(screen.getByRole('button', { name: 'Remove pill' })).toBeInTheDocument()
    rerender(<Pill onRemove={() => {}}>{[<b key="a">x</b>]}</Pill>)
    expect(screen.getByRole('button', { name: 'Remove pill' })).toBeInTheDocument()
  })

  it('takes its own dismiss name', () => {
    render(
      <Pill onRemove={() => {}} removeLabel="Clear team">
        Finance
      </Pill>,
    )
    expect(screen.getByRole('button', { name: 'Clear team' })).toBeInTheDocument()
  })

  it('does not pass the click on to what holds the pill', async () => {
    const outer = vi.fn()
    render(
      <div onClick={outer}>
        <Pill onRemove={() => {}}>Finance</Pill>
      </div>,
    )
    await userEvent.click(screen.getByRole('button'))
    expect(outer).not.toHaveBeenCalled()
  })

  it.each(['sm', 'md', 'lg'] as const)('sizes the dismiss button at %s', (size) => {
    render(
      <Pill onRemove={() => {}} size={size}>
        Finance
      </Pill>,
    )
    expect(screen.getByRole('button').className).toMatch(/-mr-/)
  })
})
