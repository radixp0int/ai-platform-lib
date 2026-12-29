import { render, screen } from '@testing-library/react'
import { use } from 'react'
import { createPortal } from 'react-dom'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PageBandSteps } from './band-steps'
import { PageBand } from './page-band'

const stats = [
  { label: 'Active', value: '9' },
  { label: 'Suspended', value: '2', note: 'Nobody can sign in' },
]

/** The band itself, which has no role of its own. */
const band = (container: HTMLElement) => container.querySelector('header')!

describe('PageBand facts', () => {
  it('lists each fact as a term and its value, and draws none when not given', () => {
    const { rerender, container } = render(
      <PageBand title="Review" facts={[{ label: 'Owner', value: 'Dana Whitfield' }]} />,
    )
    expect(screen.getByRole('term')).toHaveTextContent('Owner')
    expect(screen.getByRole('definition')).toHaveTextContent('Dana Whitfield')
    rerender(<PageBand title="Review" />)
    expect(container.querySelector('dl')).toBeNull()
  })
})

describe('PageBand', () => {
  it('draws the title as the level-one heading, with the line under it', () => {
    render(<PageBand title="Tenants" description="Every organisation." />)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tenants')
    expect(screen.getByText('Every organisation.')).toBeInTheDocument()
  })

  it('draws the trail when given one, and no trail when not', () => {
    const { rerender } = render(
      <PageBand
        title="Tenants"
        breadcrumbs={[{ label: 'Overview', href: '#o' }, { label: 'Govern' }]}
      />,
    )
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeInTheDocument()
    rerender(<PageBand title="Tenants" />)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('centres the title and its line with align="center", keeping the trail first', () => {
    render(
      <PageBand
        align="center"
        title="What should we work on?"
        description="Fourteen sources connected."
        breadcrumbs={[{ label: 'Overview', href: '#o' }, { label: 'Use' }]}
      />,
    )
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.parentElement?.parentElement).toHaveClass('text-center')
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(trail.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(heading.parentElement?.parentElement).not.toContainElement(trail)
  })

  it('opens and closes the strip from the link, and says which it will do', async () => {
    render(<PageBand title="Tenants" details={{ summary: '5 need a look', stats }} />)
    const link = screen.getByRole('button', {
      name: /5 need a look · Show details/,
    })
    expect(link).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('group', { name: 'Tenants details' })).not.toBeInTheDocument()
    await userEvent.click(link)
    expect(link).toHaveAttribute('aria-expanded', 'true')
    expect(link).toHaveTextContent('Hide details')
    const strip = screen.getByRole('group', { name: 'Tenants details' })
    expect(strip).toHaveTextContent('Nobody can sign in')
    expect(link).toHaveAttribute('aria-controls', strip.id)
  })

  it('can be controlled', async () => {
    const onOpenChange = vi.fn()
    render(<PageBand title="Tenants" details={{ stats, open: false, onOpenChange }} />)
    await userEvent.click(screen.getByRole('button', { name: /Show details/ }))
    expect(onOpenChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button', { name: /Show details/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('makes a figure a button only when it has onSelect', async () => {
    const onSelect = vi.fn()
    render(
      <PageBand
        title="Tenants"
        details={{
          stats: [
            { label: 'Active', value: '9', onSelect },
            { label: 'Seats', value: '78%' },
          ],
          defaultOpen: true,
        }}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Active/ }))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /Seats/ })).not.toBeInTheDocument()
  })

  it('puts the actions and the lifted body on the page', () => {
    render(
      <PageBand title="Tenants" actions={<button type="button">Add a tenant</button>}>
        <section aria-label="All tenants" />
      </PageBand>,
    )
    expect(screen.getByRole('button', { name: 'Add a tenant' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'All tenants' })).toBeInTheDocument()
  })

  it('narrows the title and the body together with width="compact"', () => {
    const page = (width?: 'full' | 'compact') => (
      <PageBand title="Add record" width={width}>
        <section aria-label="Body" />
      </PageBand>
    )
    const { container, rerender } = render(page())
    // The header's column and the body's column share one width.
    expect(container.querySelectorAll('[class*="max-w-[1180px]"]')).toHaveLength(2)
    expect(container.querySelectorAll('.max-w-4xl')).toHaveLength(0)
    rerender(page('compact'))
    expect(container.querySelectorAll('.max-w-4xl')).toHaveLength(2)
    expect(container.querySelectorAll('[class*="max-w-[1180px]"]')).toHaveLength(0)
    // A compact page stays compact when the content width is Wide.
    expect(container.querySelector('.max-w-4xl')?.className).not.toContain('wide:')
  })

  it('draws a footer row in the band only when given one', () => {
    const { container, rerender } = render(<PageBand title="Insights" />)
    expect(container.querySelector('[data-page-band-footer]')).toBeNull()
    rerender(<PageBand title="Insights" footer={<h2>Overview</h2>} />)
    const footer = container.querySelector('[data-page-band-footer]')
    expect(footer).toContainElement(screen.getByRole('heading', { level: 2, name: 'Overview' }))
    expect(band(container)).toContainElement(footer as HTMLElement)
  })
})

describe('PageBand glass', () => {
  it('draws decorative waves by default, hidden from assistive technology', () => {
    const { container } = render(<PageBand title="Tenants" />)
    const dots = container.querySelector('header [data-glass-dots]')
    expect(dots).toHaveAttribute('data-glass-dots', 'waves')
    expect(dots).toHaveAttribute('aria-hidden', 'true')
  })

  it('draws a pool of light with glass="pool"', () => {
    const { container } = render(<PageBand title="Tenants" glass="pool" />)
    expect(container.querySelector('header [data-glass-dots]')).toHaveAttribute(
      'data-glass-dots',
      'pool',
    )
  })

  it('keeps the flat band, with no dots, with glass={false}', () => {
    const { container } = render(<PageBand title="Tenants" glass={false} />)
    expect(container.querySelector('[data-glass-dots]')).toBeNull()
    expect(band(container)).toHaveClass('bg-brand-900')
  })

  it('draws the band as a gradient, framing the dots', () => {
    const { container } = render(<PageBand title="Tenants" />)
    expect(band(container)).toHaveClass('relative', 'isolate')
    expect(band(container).className).toContain('linear-gradient(to_bottom')
  })

  it('moves the pool only for the pool: the corner is fixed and needs no pointer', () => {
    const pool = render(<PageBand title="Tenants" glass="pool" />)
    expect(
      (pool.container.firstElementChild as HTMLElement).style.getPropertyValue('--glass-x'),
    ).toBe('63.8%')
    const corner = render(<PageBand title="Tenants" glass="corner" />)
    expect(
      (corner.container.firstElementChild as HTMLElement).style.getPropertyValue('--glass-x'),
    ).toBe('')
  })
})

describe('PageBand steps place', () => {
  function Flow() {
    const place = use(PageBandSteps)
    return place ? createPortal(<p>Steps go here</p>, place) : null
  }

  it('gives a flow inside it a place in the band to draw its steps', () => {
    const { container } = render(
      <PageBand title="Add source">
        <Flow />
      </PageBand>,
    )
    expect(container.querySelector('header')).toContainElement(screen.getByText('Steps go here'))
  })

  it('takes no room when nothing draws there', () => {
    const { container } = render(<PageBand title="Add source" />)
    expect(container.querySelector('[data-page-band-steps]')).toBeEmptyDOMElement()
  })
})

describe('PageBand landmarks', () => {
  it('is not a second banner under the top bar', () => {
    render(<PageBand title="Tenants" />)
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })
})
