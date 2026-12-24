import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConversationMapStylePicker } from './conversation-map-style-picker'

describe('ConversationMapStylePicker', () => {
  it('is a radio group of two, the chosen one checked and each described', () => {
    render(<ConversationMapStylePicker value="corner" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Map style' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Hover corner' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Outline' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Outline' })).toHaveAccessibleDescription(
      'Your questions as a list in a panel on the right.',
    )
  })

  it('reports the style picked', async () => {
    const onChange = vi.fn()
    render(<ConversationMapStylePicker value="corner" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Outline' }))
    expect(onChange).toHaveBeenCalledWith('outline')
  })

  it('takes its own words', () => {
    render(
      <ConversationMapStylePicker
        value="outline"
        onValueChange={vi.fn()}
        title="Minimap"
        description="Where it goes."
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Minimap' })).toBeInTheDocument()
    expect(screen.getByText('Where it goes.')).toBeInTheDocument()
  })

  it('renames either style, and keeps the English for a field it is not given', () => {
    render(
      <ConversationMapStylePicker
        value="outline"
        onValueChange={vi.fn()}
        labels={{
          outline: { label: 'Sidebar list', hint: 'Questions at the side.' },
          corner: { label: 'Pop-over' },
        }}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Sidebar list' })).toHaveAccessibleDescription(
      'Questions at the side.',
    )
    expect(screen.getByRole('radio', { name: 'Pop-over' })).toHaveAccessibleDescription(
      'Point at the top right to see it. Click to keep it open.',
    )
    expect(screen.queryByRole('radio', { name: 'Outline' })).not.toBeInTheDocument()
  })
})
