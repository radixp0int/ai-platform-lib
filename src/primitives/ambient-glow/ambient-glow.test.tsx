import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AmbientGlow } from './ambient-glow'

describe('AmbientGlow', () => {
  it('is a backdrop a screen reader skips and a pointer passes through', () => {
    const { container } = render(<AmbientGlow />)
    const glow = container.firstElementChild
    expect(glow).toHaveAttribute('aria-hidden', 'true')
    expect(glow).toHaveClass('pointer-events-none', '-z-10')
  })
})
