import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Slider } from './slider'

const slider = () => screen.getByRole('slider')
const progress = () => slider().style.getPropertyValue('--slider-progress')

describe('Slider', () => {
  it('runs from 0 to 100 in steps of 1, starting at the minimum', () => {
    render(<Slider aria-label="Volume" />)
    expect(slider()).toHaveAttribute('min', '0')
    expect(slider()).toHaveAttribute('max', '100')
    expect(slider()).toHaveAttribute('step', '1')
    expect(slider()).toHaveValue('0')
  })

  it('shows its value, and can hide it', () => {
    const { rerender } = render(<Slider aria-label="Volume" defaultValue={40} />)
    expect(screen.getByText('40')).toBeInTheDocument()
    rerender(<Slider aria-label="Volume" defaultValue={40} showValue={false} />)
    expect(screen.queryByText('40')).not.toBeInTheDocument()
  })

  it('writes the value however it is told to', () => {
    render(<Slider aria-label="Volume" defaultValue={40} formatValue={(v) => `${v}%`} />)
    expect(screen.getByText('40%')).toBeInTheDocument()
  })

  it('tracks its own value when uncontrolled, and reports changes', () => {
    const onValueChange = vi.fn()
    render(<Slider aria-label="Volume" defaultValue={10} onValueChange={onValueChange} />)
    fireEvent.change(slider(), { target: { value: '70' } })
    expect(onValueChange).toHaveBeenCalledWith(70)
    expect(screen.getByText('70')).toBeInTheDocument()
    expect(progress()).toBe('70%')
  })

  it('shows what it is given when controlled, and only reports a change', () => {
    const onValueChange = vi.fn()
    render(<Slider aria-label="Volume" value={25} onValueChange={onValueChange} />)
    expect(screen.getByText('25')).toBeInTheDocument()
    fireEvent.change(slider(), { target: { value: '60' } })
    expect(onValueChange).toHaveBeenCalledWith(60)
    expect(screen.getByText('25')).toBeInTheDocument()
  })

  it('fills the track by the share between min and max', () => {
    render(<Slider aria-label="Temp" min={10} max={30} value={20} />)
    expect(progress()).toBe('50%')
  })

  it('keeps the fill between 0 and 100%, and none when the range is empty', () => {
    const { rerender } = render(<Slider aria-label="Temp" min={0} max={10} value={50} />)
    expect(progress()).toBe('100%')
    rerender(<Slider aria-label="Temp" min={0} max={10} value={-5} />)
    expect(progress()).toBe('0%')
    rerender(<Slider aria-label="Temp" min={5} max={5} value={5} />)
    expect(progress()).toBe('0%')
  })

  it('dims and locks when disabled', () => {
    render(<Slider aria-label="Volume" disabled className="mine" />)
    expect(slider()).toBeDisabled()
    expect(slider().parentElement).toHaveClass('opacity-40', 'mine')
  })

  it('works without an onValueChange', () => {
    render(<Slider aria-label="Volume" defaultValue={1} />)
    fireEvent.change(slider(), { target: { value: '5' } })
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it('keeps the caller’s style, id and ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Slider aria-label="Volume" id="vol" ref={ref} style={{ width: 120 }} />)
    expect(ref.current).toBe(slider())
    expect(slider()).toHaveAttribute('id', 'vol')
    expect(slider()).toHaveStyle({ width: '120px' })
    expect(document.querySelector('output')).toHaveAttribute('for', 'vol')
  })
})
