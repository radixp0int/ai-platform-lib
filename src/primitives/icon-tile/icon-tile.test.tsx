import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { IconTile } from './icon-tile'

const tile = (container: HTMLElement) => container.firstElementChild as HTMLElement

describe('IconTile', () => {
  it('is a 32px soft round tile that a screen reader skips', () => {
    const { container } = render(<IconTile>i</IconTile>)
    expect(tile(container)).toHaveAttribute('aria-hidden', 'true')
    expect(tile(container)).toHaveClass('rounded-full')
    expect(tile(container)).toHaveStyle({ width: '32px', height: '32px' })
  })

  it.each([
    ['soft', 'rounded-full'],
    ['chip', 'bg-chip'],
    ['plain', 'text-ink-soft'],
    ['muted', 'bg-tint/6'],
    ['warning', 'bg-caution-surface'],
    ['danger', 'text-danger-fg'],
  ] as const)('draws the %s tone', (tone, cls) => {
    const { container } = render(<IconTile tone={tone} />)
    expect(tile(container)).toHaveClass(cls)
  })

  it('takes a size, a class and a style of its own', () => {
    const { container } = render(<IconTile size={48} className="mine" style={{ opacity: 0.5 }} />)
    expect(tile(container)).toHaveClass('mine')
    expect(tile(container)).toHaveStyle({ width: '48px', height: '48px', opacity: '0.5' })
  })
})
