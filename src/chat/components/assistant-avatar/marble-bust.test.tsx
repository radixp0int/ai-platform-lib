import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MarbleBust } from './marble-bust'

describe('MarbleBust', () => {
  it('is a picture a screen reader skips, at the size it is given, in the state it is given', () => {
    const { container } = render(<MarbleBust size={32} state="talking" />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('width', '32')
    expect(svg).toHaveAttribute('data-state', 'talking')
    expect(svg).toHaveAttribute('data-avatar', 'marble-bust')
  })

  it('takes a class, and clips to its own tile', () => {
    const { container } = render(<MarbleBust size={24} state="idle" className="mine" />)
    expect(container.querySelector('svg')).toHaveClass('mine')
    const clip = container.querySelector('clipPath')!
    expect(container.querySelector('g[clip-path]')).toHaveAttribute('clip-path', `url(#${clip.id})`)
  })

  it('gives two busts their own clip, so neither borrows the other’s', () => {
    const { container } = render(
      <>
        <MarbleBust size={24} state="idle" />
        <MarbleBust size={24} state="idle" />
      </>,
    )
    const ids = [...container.querySelectorAll('clipPath')].map((c) => c.id)
    expect(new Set(ids).size).toBe(2)
  })
})
