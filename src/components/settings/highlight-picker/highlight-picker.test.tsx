import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { HighlightOption } from '../../../lib/settings/appearance'
import { HighlightPicker } from './highlight-picker'

const OPTIONS: HighlightOption[] = [
  { id: 'orange', label: 'Orange', swatch: '#ef6a00' },
  { id: 'teal', label: 'Teal', swatch: '#14b8a6' },
]

describe('HighlightPicker', () => {
  it('draws nothing without options', () => {
    const { container } = render(<HighlightPicker options={[]} value="x" onValueChange={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is a radio group with a named chip for each colour, the chosen one checked', () => {
    render(<HighlightPicker options={OPTIONS} value="teal" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Citation highlight' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Orange' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radio', { name: 'Teal' })).toHaveAttribute('aria-checked', 'true')
  })

  it('reports the colour that is picked', async () => {
    const onChange = vi.fn()
    render(<HighlightPicker options={OPTIONS} value="orange" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Teal' }))
    expect(onChange).toHaveBeenCalledWith('teal')
  })

  it('previews the choice in a sample sentence, in a scope that carries its colour', () => {
    const { container } = render(
      <HighlightPicker options={OPTIONS} value="teal" onValueChange={vi.fn()} />,
    )
    const preview = container.querySelector('[data-chat-highlight]')!
    expect(preview).toHaveAttribute('data-chat-highlight', 'teal')
    expect(preview.querySelector('mark')).toHaveTextContent('86 documents still answer questions')
  })

  it('takes its own preview, or none', () => {
    const { container, rerender } = render(
      <HighlightPicker
        options={OPTIONS}
        value="teal"
        onValueChange={vi.fn()}
        preview={<mark>Quoted</mark>}
      />,
    )
    expect(container.querySelector('mark')).toHaveTextContent('Quoted')
    rerender(
      <HighlightPicker options={OPTIONS} value="teal" onValueChange={vi.fn()} preview={null} />,
    )
    expect(container.querySelector('[data-chat-highlight]')).toBeNull()
  })

  it('takes its own title and description', () => {
    render(
      <HighlightPicker
        options={OPTIONS}
        value="teal"
        onValueChange={vi.fn()}
        title="Quote colour"
        description="Pick one."
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Quote colour' })).toBeInTheDocument()
    expect(screen.getByText('Pick one.')).toBeInTheDocument()
  })
})

describe('HighlightPicker keys', () => {
  it('takes Tab once, on the chosen colour, and chooses with the arrows', async () => {
    const onChange = vi.fn()
    render(<HighlightPicker options={OPTIONS} value="orange" onValueChange={onChange} />)
    const [orange, teal] = screen.getAllByRole('radio')
    expect(orange).toHaveAttribute('tabindex', '0')
    expect(teal).toHaveAttribute('tabindex', '-1')
    await userEvent.tab()
    expect(orange).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(teal).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('teal')
    // Round the end, and back.
    await userEvent.keyboard('{ArrowDown}')
    expect(orange).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(teal).toHaveFocus()
  })

  it('takes Tab on the first when none is chosen', () => {
    render(<HighlightPicker options={OPTIONS} value="gone" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radio', { name: 'Orange' })).toHaveAttribute('tabindex', '0')
  })
})
