import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageSection } from './page-section'

describe('PageSection', () => {
  it('is a region named by its title, with an id to scroll to', () => {
    render(
      <PageSection id="usage" title="Usage">
        <p>The content</p>
      </PageSection>,
    )
    const section = screen.getByRole('region', { name: 'Usage' })
    expect(section).toHaveAttribute('id', 'usage')
    expect(screen.getByRole('heading', { level: 2, name: 'Usage' })).toHaveAttribute(
      'id',
      'usage-title',
    )
    expect(section).toHaveTextContent('The content')
  })

  it('shows an icon, a description and actions only when it has them', () => {
    const { container, rerender } = render(
      <PageSection id="a" title="A">
        x
      </PageSection>,
    )
    expect(container.querySelector('svg, [aria-hidden="true"]')).toBeNull()
    expect(container.querySelector('p')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    rerender(
      <PageSection
        id="a"
        title="A"
        icon={<svg data-testid="glyph" />}
        description="A line under the title"
        actions={<button type="button">Export</button>}
      >
        x
      </PageSection>,
    )
    expect(screen.getByTestId('glyph')).toBeInTheDocument()
    expect(screen.getByText('A line under the title')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument()
  })

  it('keeps an icon or description that is falsy but given', () => {
    render(
      <PageSection id="a" title="A" icon={0} description="">
        x
      </PageSection>,
    )
    // Only null and undefined mean "none".
    expect(document.querySelector('section p')).toBeInTheDocument()
  })

  it('can be set in a band, and takes its own column', () => {
    const { container, rerender } = render(
      <PageSection id="a" title="A">
        x
      </PageSection>,
    )
    const section = container.querySelector('section')!
    expect(section).not.toHaveClass('bg-tint/3')
    expect(section.firstElementChild).toHaveClass('max-w-[1180px]')
    rerender(
      <PageSection id="a" title="A" banded columnClassName="max-w-3xl">
        x
      </PageSection>,
    )
    expect(section).toHaveClass('bg-tint/3')
    expect(section.firstElementChild).toHaveClass('max-w-3xl')
    expect(section.firstElementChild).not.toHaveClass('max-w-[1180px]')
  })
})
