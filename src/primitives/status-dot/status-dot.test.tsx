import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusDot } from './status-dot'

const dot = (container: HTMLElement) => container.firstElementChild as HTMLElement

describe('StatusDot', () => {
  it('is a round marker a screen reader skips', () => {
    const { container } = render(<StatusDot />)
    expect(dot(container)).toHaveAttribute('aria-hidden', 'true')
    expect(dot(container)).toHaveClass('rounded-full')
  })

  it('sets a width and height only when given a size', () => {
    const { container, rerender } = render(<StatusDot className="bg-success" />)
    expect(dot(container).style.width).toBe('')
    rerender(<StatusDot size={8} />)
    expect(dot(container)).toHaveStyle({ width: '8px', height: '8px' })
  })

  it('keeps the caller’s style and class', () => {
    const { container } = render(<StatusDot style={{ opacity: 0.5 }} className="mine" />)
    expect(dot(container)).toHaveStyle({ opacity: '0.5' })
    expect(dot(container)).toHaveClass('mine')
  })
})
