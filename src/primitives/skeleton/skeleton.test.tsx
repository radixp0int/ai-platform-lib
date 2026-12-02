import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Skeleton } from './skeleton'

describe('Skeleton', () => {
  it('is a pulsing block', () => {
    const { container } = render(<Skeleton />)
    expect(container.firstElementChild).toHaveClass('animate-pulse', 'block')
  })

  it('takes a class and attributes', () => {
    const { container } = render(<Skeleton className="h-4 w-20" data-testid="line" />)
    expect(container.firstElementChild).toHaveClass('h-4', 'w-20')
    expect(container.firstElementChild).toHaveAttribute('data-testid', 'line')
  })
})
