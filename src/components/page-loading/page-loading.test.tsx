import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PageLoading } from './page-loading'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const trail = [{ label: 'Overview', href: '#o' }, { label: 'Measure' }]

describe('PageLoading', () => {
  it('draws the page’s band at once, with its trail and title, and a status line', () => {
    render(<PageLoading title="Insights" breadcrumbs={trail} delay={0} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Insights' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Measure')
    expect(screen.getByRole('status')).toHaveTextContent('Loading Insights…')
  })

  it('says what it is told in the status line, instead', () => {
    render(<PageLoading title="Insights" label="Fetching the numbers…" delay={0} />)
    expect(screen.getByRole('status')).toHaveTextContent('Fetching the numbers…')
  })

  it('draws nothing for 200 ms by default, so a fast load never flashes it', () => {
    render(<PageLoading title="Insights" />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(199))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status')).toHaveTextContent('Loading Insights…')
  })

  it('waits as long as it is told to', () => {
    render(<PageLoading title="Insights" delay={300} />)
    act(() => vi.advanceTimersByTime(299))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('is busy from the start, even before it draws', () => {
    const { container } = render(<PageLoading title="Insights" />)
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true')
  })

  it('marks the nearest main landmark busy while it is there, and clears it when it goes', () => {
    const { unmount } = render(
      <main aria-label="Page">
        <PageLoading title="Insights" delay={0} />
      </main>,
    )
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('aria-busy', 'true')
    unmount()
    expect(main).not.toBeInTheDocument()
  })

  it('leaves a main that was already busy as it found it', () => {
    const view = render(
      <main aria-busy="true">
        <PageLoading title="Insights" delay={0} />
      </main>,
    )
    const main = view.container.querySelector('main')!
    view.rerender(<main aria-busy="true" />)
    expect(main).toHaveAttribute('aria-busy', 'true')
  })

  it('removes the mark from the main when the page arrives', () => {
    const view = render(
      <main>
        <PageLoading title="Insights" delay={0} />
      </main>,
    )
    const main = view.container.querySelector('main')!
    expect(main).toHaveAttribute('aria-busy', 'true')
    view.rerender(<main />)
    expect(main).not.toHaveAttribute('aria-busy')
  })

  it('draws the page’s own layout as a skeleton, hidden from assistive tech, with no words', () => {
    const { container } = render(<PageLoading title="Insights" delay={0} />)
    const skeleton = container.querySelector('[aria-hidden="true"].flex.flex-col.gap-4')!
    expect(skeleton).toBeInTheDocument()
    expect(skeleton.textContent).toBe('')
    // Four stat cards, a chart and a list, and one wide card.
    expect(skeleton.querySelectorAll(':scope > div:first-child > div')).toHaveLength(4)
    expect(skeleton.children).toHaveLength(3)
    // Still: nothing in it pulses or shimmers.
    expect(skeleton.querySelector('[class*="animate-"]')).toBeNull()
  })

  it('is as tall as the page’s own band, 265 px unless told otherwise, so the page does not jump', () => {
    const { rerender } = render(<PageLoading title="Insights" delay={0} />)
    expect(screen.getByRole('banner')).toHaveStyle({ minHeight: '265px' })
    rerender(<PageLoading title="Insights" delay={0} bandHeight={175} />)
    expect(screen.getByRole('banner')).toHaveStyle({ minHeight: '175px' })
  })

  it('draws the page’s own skeleton instead, when given one', () => {
    render(
      <PageLoading title="Insights" delay={0}>
        <section aria-label="Mine" />
      </PageLoading>,
    )
    expect(screen.getByRole('region', { name: 'Mine' })).toBeInTheDocument()
  })

  it('stands a ghost where the actions go, and not when there are none', () => {
    const { container, rerender } = render(<PageLoading title="Insights" delay={0} />)
    expect(container.querySelector('header .h-9.w-24[aria-hidden="true"]')).not.toBeNull()
    rerender(<PageLoading title="Insights" delay={0} withActions={false} />)
    expect(container.querySelector('header .h-9.w-24')).toBeNull()
  })

  it('wears the loading glass: swept, and quick', () => {
    const { container } = render(<PageLoading title="Insights" delay={0} />)
    expect(container.querySelector('header [data-glass-dots]')).toHaveAttribute('data-pace', 'busy')
  })
})
