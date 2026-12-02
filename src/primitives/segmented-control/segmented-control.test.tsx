import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SegmentedControl } from './segmented-control'

const OPTIONS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days', disabled: true },
]

describe('SegmentedControl', () => {
  it('is a group of buttons with the chosen one pressed', () => {
    render(<SegmentedControl label="Range" value="30" options={OPTIONS} onValueChange={() => {}} />)
    expect(screen.getByRole('group', { name: 'Range' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('reports the value of the button chosen', async () => {
    const onValueChange = vi.fn()
    render(
      <SegmentedControl label="Range" value="30" options={OPTIONS} onValueChange={onValueChange} />,
    )
    await userEvent.click(screen.getByRole('button', { name: '7 days' }))
    expect(onValueChange).toHaveBeenCalledWith('7')
  })

  it('cannot choose a disabled option', async () => {
    const onValueChange = vi.fn()
    render(
      <SegmentedControl label="Range" value="7" options={OPTIONS} onValueChange={onValueChange} />,
    )
    await userEvent.click(screen.getByRole('button', { name: '90 days' }))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('has a default tone and an inverse one for a brand band', () => {
    const { rerender } = render(
      <SegmentedControl label="Range" value="7" options={OPTIONS} onValueChange={() => {}} />,
    )
    expect(screen.getByRole('group')).toHaveAttribute('data-tone', 'default')
    expect(screen.getByRole('button', { name: '7 days' })).toHaveClass('text-accent-fg')
    rerender(
      <SegmentedControl
        label="Range"
        value="7"
        options={OPTIONS}
        onValueChange={() => {}}
        tone="inverse"
        className="mine"
      />,
    )
    expect(screen.getByRole('group')).toHaveAttribute('data-tone', 'inverse')
    expect(screen.getByRole('group')).toHaveClass('mine')
    expect(screen.getByRole('button', { name: '7 days' })).toHaveClass('bg-white')
    expect(screen.getByRole('button', { name: '30 days' })).toHaveClass('text-brand-100')
  })
})
