import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConversationMapStylePicker } from './conversation-map-style-picker'

describe('ConversationMapStylePicker', () => {
  it('is a radio group of two, the chosen one checked and each described', () => {
    render(<ConversationMapStylePicker value="corner" onChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Map style' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Hover corner' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Outline' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveAccessibleDescription(
      'Your questions as a list in a panel on the right.',
    )
  })

  it('reports the style picked', async () => {
    const onChange = vi.fn()
    render(<ConversationMapStylePicker value="corner" onChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Outline' }))
    expect(onChange).toHaveBeenCalledWith('outline')
  })

  it('takes its own words', () => {
    render(
      <ConversationMapStylePicker
        value="outline"
        onChange={vi.fn()}
        title="Minimap"
        description="Where it goes."
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Minimap' })).toBeInTheDocument()
    expect(screen.getByText('Where it goes.')).toBeInTheDocument()
  })
})
