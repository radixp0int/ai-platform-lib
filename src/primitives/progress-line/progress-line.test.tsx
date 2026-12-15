import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressLine } from './progress-line'

describe('ProgressLine', () => {
  it('is a progressbar named by its label, with no value', () => {
    render(<ProgressLine label="Signing out" />)
    expect(screen.getByRole('progressbar', { name: 'Signing out' })).not.toHaveAttribute(
      'aria-valuenow',
    )
  })

  it('is decoration without a label', () => {
    const { container } = render(<ProgressLine />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('frames its own light, unless the caller has placed it', () => {
    const { container, rerender } = render(<ProgressLine className="h-1 w-full" />)
    expect(container.firstElementChild).toHaveClass('relative')
    rerender(<ProgressLine className="absolute inset-x-0 bottom-0 h-0.5" />)
    expect(container.firstElementChild).not.toHaveClass('relative')
  })
})
