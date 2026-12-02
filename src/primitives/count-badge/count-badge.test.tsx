import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CountBadge } from './count-badge'

describe('CountBadge', () => {
  it('shows the count', () => {
    render(<CountBadge count={7} />)
    expect(screen.getByText('7')).toBeInTheDocument()
  })

  it('draws nothing for zero or less', () => {
    const { container, rerender } = render(<CountBadge count={0} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<CountBadge count={-3} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('stops at 99, or at the max it is given, with a plus', () => {
    const { rerender } = render(<CountBadge count={99} />)
    expect(screen.getByText('99')).toBeInTheDocument()
    rerender(<CountBadge count={100} />)
    expect(screen.getByText('99+')).toBeInTheDocument()
    rerender(<CountBadge count={12} max={9} />)
    expect(screen.getByText('9+')).toBeInTheDocument()
  })

  it('sits inline by default and can sit on a corner', () => {
    const { rerender } = render(<CountBadge count={3} />)
    expect(screen.getByText('3')).toHaveClass('h-[18px]')
    rerender(<CountBadge count={3} placement="corner" />)
    expect(screen.getByText('3')).toHaveClass('absolute', 'z-20')
  })

  it('takes a class', () => {
    render(<CountBadge count={3} className="mine" />)
    expect(screen.getByText('3')).toHaveClass('mine')
  })
})
