import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SectionLabel } from './section-label'

describe('SectionLabel', () => {
  it('is a soft, medium span by default', () => {
    render(<SectionLabel>Recent</SectionLabel>)
    const label = screen.getByText('Recent')
    expect(label.tagName).toBe('SPAN')
    expect(label).toHaveClass('uppercase', 'text-ink-soft', 'text-[11px]')
  })

  it.each([
    ['sm', 'text-[10.5px]'],
    ['xs', 'text-[10px]'],
    ['md', 'text-[11px]'],
  ] as const)('draws the %s size', (size, cls) => {
    render(<SectionLabel size={size}>Label</SectionLabel>)
    expect(screen.getByText('Label')).toHaveClass(cls)
  })

  it('has a caution tone, and an inherit one that sets no colour', () => {
    const { rerender } = render(<SectionLabel tone="caution">Label</SectionLabel>)
    expect(screen.getByText('Label')).toHaveClass('text-caution')
    rerender(<SectionLabel tone="inherit">Label</SectionLabel>)
    expect(screen.getByText('Label').className).not.toMatch(/text-ink-soft|text-caution/)
  })

  it('can be a heading, and takes a class and attributes', () => {
    render(
      <SectionLabel as="h3" className="mine" id="x">
        Heading
      </SectionLabel>,
    )
    const heading = screen.getByRole('heading', { level: 3, name: 'Heading' })
    expect(heading).toHaveClass('mine')
    expect(heading).toHaveAttribute('id', 'x')
  })
})
