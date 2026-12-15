import { render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SHIPPED_HIGHLIGHTS, SHIPPED_PALETTES, usePaletteClass } from './appearance'

function Palette({ palette, target }: { palette: string; target?: HTMLElement | null }) {
  usePaletteClass(palette, target)
  return null
}

afterEach(() => {
  document.documentElement.className = ''
})

describe('usePaletteClass', () => {
  it('puts the palette on <html>, replacing the one before it and keeping other classes', () => {
    document.documentElement.classList.add('dark')
    const { rerender } = render(<Palette palette="navy" />)
    expect(document.documentElement.classList.contains('chat-theme-navy')).toBe(true)
    rerender(<Palette palette="indigo" />)
    expect([...document.documentElement.classList].sort()).toEqual(['chat-theme-indigo', 'dark'])
  })

  it('themes the element it is given instead, for the widget', () => {
    const root = document.createElement('div')
    render(<Palette palette="deep" target={root} />)
    expect(root.className).toBe('chat-theme-deep')
    expect(document.documentElement.className).toBe('')
  })
})

describe('what ships', () => {
  it('has unique ids for the palettes and the highlights', () => {
    for (const list of [SHIPPED_PALETTES, SHIPPED_HIGHLIGHTS]) {
      expect(new Set(list.map((o) => o.id)).size).toBe(list.length)
    }
  })
})
