import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QueueStylePicker } from './queue-style-picker'

describe('QueueStylePicker', () => {
  it('is a radio group of two, the chosen one checked and each described', () => {
    render(<QueueStylePicker value="simple" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Queue style' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Simple' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Advanced' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Advanced' })).toHaveAccessibleDescription(
      'Edit, reorder, send one now, pause, clear all, and chain questions.',
    )
  })

  it('reports the style picked', async () => {
    const onChange = vi.fn()
    render(<QueueStylePicker value="simple" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Advanced' }))
    expect(onChange).toHaveBeenCalledWith('advanced')
  })

  it('takes its own words, and keeps the English for a field it is not given', () => {
    render(
      <QueueStylePicker
        value="advanced"
        onValueChange={vi.fn()}
        title="Line-up"
        description="How much it does."
        labels={{ simple: { label: 'Short list' } }}
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Line-up' })).toBeInTheDocument()
    expect(screen.getByText('How much it does.')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Short list' })).toHaveAccessibleDescription(
      'A short list of what is up next. Remove a message or click it to edit.',
    )
  })
})
