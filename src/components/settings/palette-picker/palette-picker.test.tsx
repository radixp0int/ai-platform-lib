import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PaletteOption } from '../../../lib/settings/appearance'
import { PalettePicker } from './palette-picker'

const OPTIONS: PaletteOption[] = [
  {
    id: 'navy',
    label: 'Navy',
    hint: 'Calm navy.',
    canvas: '#04172a',
    panel: '#0a2440',
    action: '#ef6a00',
  },
  { id: 'deep', label: 'Deep', canvas: '#001e33', panel: '#04263c', action: '#ef6a00' },
]

describe('PalettePicker', () => {
  it('draws nothing without options', () => {
    const { container } = render(<PalettePicker options={[]} value="x" onValueChange={vi.fn()} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is a radio group with a radio for each palette, the chosen one checked', () => {
    render(<PalettePicker options={OPTIONS} value="deep" onValueChange={vi.fn()} />)
    expect(screen.getByRole('radiogroup', { name: 'Palette' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Navy' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radio', { name: 'Deep' })).toHaveAttribute('aria-checked', 'true')
  })

  it('says which is chosen with a mark as well as a ring', () => {
    const { container, rerender } = render(
      <PalettePicker options={OPTIONS} value="deep" onValueChange={vi.fn()} />,
    )
    const marks = () => container.querySelectorAll('button svg')
    expect(marks()).toHaveLength(1)
    expect(screen.getByRole('radio', { name: 'Deep' })).toContainElement(marks()[0] as HTMLElement)
    rerender(<PalettePicker options={OPTIONS} value="none" onValueChange={vi.fn()} />)
    expect(marks()).toHaveLength(0)
  })

  it('previews each palette in its own colours', () => {
    render(<PalettePicker options={OPTIONS} value="navy" onValueChange={vi.fn()} />)
    const plate = screen.getByRole('radio', { name: 'Navy' }).querySelector('span')!
    expect(plate.style.background).toContain('rgb(4, 23, 42)')
  })

  it('writes the chosen palette’s hint, and nothing when it has none or none is chosen', () => {
    const { rerender } = render(
      <PalettePicker options={OPTIONS} value="navy" onValueChange={vi.fn()} />,
    )
    expect(screen.getByText('Calm navy.')).toBeInTheDocument()
    rerender(<PalettePicker options={OPTIONS} value="deep" onValueChange={vi.fn()} />)
    expect(screen.queryByText('Calm navy.')).toBeNull()
    rerender(<PalettePicker options={OPTIONS} value="gone" onValueChange={vi.fn()} />)
    expect(screen.queryByText('Calm navy.')).toBeNull()
  })

  it('reports the palette that is picked', async () => {
    const onChange = vi.fn()
    render(<PalettePicker options={OPTIONS} value="navy" onValueChange={onChange} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Deep' }))
    expect(onChange).toHaveBeenCalledWith('deep')
  })

  it('takes its own title and description', () => {
    render(
      <PalettePicker
        options={OPTIONS}
        value="navy"
        onValueChange={vi.fn()}
        title="Night colours"
        description="Pick one."
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'Night colours' })).toBeInTheDocument()
    expect(screen.getByText('Pick one.')).toBeInTheDocument()
  })
})

describe('PalettePicker keys', () => {
  it('is one Tab stop, on the chosen tile, and the arrows choose', async () => {
    const onChange = vi.fn()
    render(<PalettePicker options={OPTIONS} value="deep" onValueChange={onChange} />)
    await userEvent.tab()
    expect(screen.getByRole('radio', { name: 'Deep' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'Navy' })).toHaveAttribute('tabindex', '-1')
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'Navy' })).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('navy')
  })
})
