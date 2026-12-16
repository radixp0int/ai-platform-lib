import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LoadingScreen } from './loading-screen'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const trail = [{ label: 'Overview', href: '#o' }, { label: 'Measure' }]
const skeleton = (container: HTMLElement) =>
  container.querySelector('[aria-hidden="true"].flex.flex-col.gap-4')

describe('LoadingScreen', () => {
  it('names what is loading in the band and the status line', () => {
    render(<LoadingScreen name="Insights" delay={0} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Insights' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading Insights…')
  })

  it('says only that it is loading when it is not told what', () => {
    render(<LoadingScreen delay={0} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Loading' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Getting things ready…')
  })

  it('draws the trail when given one, and none otherwise', () => {
    const { rerender } = render(<LoadingScreen name="Insights" breadcrumbs={trail} delay={0} />)
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Measure')
    rerender(<LoadingScreen name="Insights" delay={0} />)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('says what it is told in the status line, instead', () => {
    render(<LoadingScreen name="Insights" label="Fetching the numbers…" delay={0} />)
    expect(screen.getByRole('status')).toHaveTextContent('Fetching the numbers…')
  })

  it('draws nothing for 300 ms by default, so a fast load never flashes it', () => {
    render(<LoadingScreen name="Insights" />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(299))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status')).toHaveTextContent('Loading Insights…')
  })

  it('waits as long as it is told to', () => {
    render(<LoadingScreen name="Insights" delay={500} />)
    act(() => vi.advanceTimersByTime(499))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('is busy from the start, even before it draws', () => {
    const { container } = render(<LoadingScreen name="Insights" />)
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true')
  })

  it('marks the nearest main landmark busy while it is there, and clears it when it goes', () => {
    const view = render(
      <main>
        <LoadingScreen delay={0} />
      </main>,
    )
    const main = view.container.querySelector('main')!
    expect(main).toHaveAttribute('aria-busy', 'true')
    view.rerender(<main />)
    expect(main).not.toHaveAttribute('aria-busy')
  })

  it('leaves a main that was already busy as it found it', () => {
    const view = render(
      <main aria-busy="true">
        <LoadingScreen delay={0} />
      </main>,
    )
    const main = view.container.querySelector('main')!
    view.rerender(<main aria-busy="true" />)
    expect(main).toHaveAttribute('aria-busy', 'true')
  })

  it('draws a plain skeleton under the band, hidden from assistive tech, with no words', () => {
    const { container } = render(<LoadingScreen delay={0} />)
    const plain = skeleton(container)!
    expect(plain.textContent).toBe('')
    // Two cards side by side, and one wide.
    expect(plain.children).toHaveLength(2)
    expect(plain.firstElementChild!.children).toHaveLength(2)
    // Still: nothing in it pulses or shimmers.
    expect(plain.querySelector('[class*="animate-"]')).toBeNull()
  })

  it('draws the host’s own skeleton instead, and none with null', () => {
    const { container, rerender } = render(
      <LoadingScreen delay={0}>
        <section aria-label="Mine" />
      </LoadingScreen>,
    )
    expect(screen.getByRole('region', { name: 'Mine' })).toBeInTheDocument()
    expect(skeleton(container)).toBeNull()
    rerender(<LoadingScreen delay={0}>{null}</LoadingScreen>)
    expect(skeleton(container)).toBeNull()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('is as tall as its words unless the host gives the band a height', () => {
    const { rerender } = render(<LoadingScreen delay={0} />)
    expect(screen.getByRole('banner').getAttribute('style') ?? '').not.toContain('min-height')
    rerender(<LoadingScreen delay={0} bandHeight={175} />)
    expect(screen.getByRole('banner')).toHaveStyle({ minHeight: '175px' })
  })

  it('stands a ghost where actions go only when asked', () => {
    const { container, rerender } = render(<LoadingScreen delay={0} />)
    expect(container.querySelector('header .h-9.w-24')).toBeNull()
    rerender(<LoadingScreen delay={0} withActions />)
    expect(container.querySelector('header .h-9.w-24[aria-hidden="true"]')).not.toBeNull()
  })

  it('wears the loading glass: swept, and quick', () => {
    const { container } = render(<LoadingScreen delay={0} />)
    expect(container.querySelector('header [data-glass-dots]')).toHaveAttribute('data-pace', 'busy')
  })
})
