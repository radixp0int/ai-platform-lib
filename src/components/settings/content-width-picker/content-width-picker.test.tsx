import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ContentWidthPicker } from './content-width-picker'

describe('ContentWidthPicker', () => {
  it('is a radio group of two, the chosen one checked and each described', () => {
    render(<ContentWidthPicker value="wide" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Content width' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Wide' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Standard' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Wide' })).toHaveAccessibleDescription(
      'Small margins. Tables and chat use the room.',
    )
  })

  it('reports the width picked', async () => {
    const onChange = vi.fn()
    render(<ContentWidthPicker value="standard" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Wide' }))
    expect(onChange).toHaveBeenCalledWith('wide')
  })

  it('takes its own words, and leaves the narrow-screen note out when told', () => {
    render(
      <ContentWidthPicker
        value="standard"
        onValueChange={vi.fn()}
        title="Page width"
        description="For every page."
        narrowNote={null}
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Page width' })).toBeInTheDocument()
    expect(screen.getByText('For every page.')).toBeInTheDocument()
    expect(screen.queryByText(/too narrow/)).not.toBeInTheDocument()
  })
})
