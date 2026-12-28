import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TONE_TAG, toneGlyph, toneRole } from './tone'
import type { AlertTone } from './types'

const TONES: AlertTone[] = ['info', 'success', 'warning', 'danger']

describe('tone', () => {
  it('gives every tone a glyph of its own, at the size asked for', () => {
    const paths = TONES.map((tone) => {
      const { container } = render(<>{toneGlyph(tone, 20)}</>)
      const svg = container.querySelector('svg')!
      expect(svg).toHaveAttribute('width', '20')
      expect(svg).toHaveAttribute('height', '20')
      return container.innerHTML
    })
    expect(new Set(paths).size).toBe(TONES.length)
  })

  it('draws a glyph at 16px unless told otherwise', () => {
    const { container } = render(<>{toneGlyph('info')}</>)
    expect(container.querySelector('svg')).toHaveAttribute('width', '16')
  })

  it.each([
    ['info', 'status'],
    ['success', 'status'],
    ['warning', 'status'],
    ['danger', 'alert'],
  ] as const)('announces %s as a %s', (tone, role) => {
    expect(toneRole(tone)).toBe(role)
  })

  it('shapes the tag in capitals and leaves the colour to the caller', () => {
    expect(TONE_TAG).toContain('uppercase')
    expect(TONE_TAG).not.toMatch(/\b(bg|text)-(?!label)/)
  })
})
