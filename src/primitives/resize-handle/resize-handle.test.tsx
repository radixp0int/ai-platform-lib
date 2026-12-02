import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ResizeHandle } from './resize-handle'

describe('ResizeHandle', () => {
  it('is a vertical separator named “Resize panel”', () => {
    render(<ResizeHandle onPointerDown={() => {}} />)
    const grip = screen.getByRole('separator', { name: 'Resize panel' })
    expect(grip).toHaveAttribute('aria-orientation', 'vertical')
  })

  it('takes another name and a class', () => {
    render(<ResizeHandle onPointerDown={() => {}} aria-label="Resize chat" className="mine" />)
    expect(screen.getByRole('separator', { name: 'Resize chat' })).toHaveClass('mine')
  })

  it('starts a drag on pointer down', () => {
    const onPointerDown = vi.fn()
    render(<ResizeHandle onPointerDown={onPointerDown} />)
    fireEvent.pointerDown(screen.getByRole('separator'))
    expect(onPointerDown).toHaveBeenCalledTimes(1)
  })

  it('stays highlighted while it is being dragged', () => {
    const { rerender } = render(<ResizeHandle onPointerDown={() => {}} />)
    const mark = () => screen.getByRole('separator').firstElementChild
    expect(mark()).toHaveClass('bg-transparent')
    rerender(<ResizeHandle onPointerDown={() => {}} active />)
    expect(mark()).toHaveClass('bg-accent/70')
  })
})
