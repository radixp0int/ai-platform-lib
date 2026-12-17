import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../../lib/uiSize'
import { PendingLine } from './pending-line'
import type { PendingLineProps } from './types'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const status = () => screen.getByRole('status')

describe('PendingLine, when it speaks', () => {
  it('holds its place from the start but says nothing before 200 ms', () => {
    render(<PendingLine />)
    expect(status()).toBeInTheDocument()
    expect(status()).toBeEmptyDOMElement()
    wait(199)
    expect(status()).toBeEmptyDOMElement()
    wait(1)
    expect(status()).toHaveTextContent('Working on it…')
  })

  it('never says anything for a reply that comes back in time', () => {
    const { unmount } = render(<PendingLine />)
    wait(100)
    unmount()
    // Nothing left to fire into an unmounted line.
    expect(vi.getTimerCount()).toBe(0)
  })

  it('says it with the same shimmer the reasoning toggle uses', () => {
    render(<PendingLine />)
    wait(200)
    expect(screen.getByText('Working on it…')).toHaveClass('shimmer-text')
  })

  it('keeps the chevron’s place empty, so the reasoning toggle can take over without a move', () => {
    render(<PendingLine />)
    wait(200)
    const slot = screen.getByText('Working on it…').previousElementSibling
    expect(slot).toHaveAttribute('aria-hidden', 'true')
    expect(slot).toBeEmptyDOMElement()
    expect(slot).toHaveClass('size-3.5')
  })

  it('tightens in the compact size', () => {
    render(
      <UiSizeProvider value="compact">
        <PendingLine />
      </UiSizeProvider>,
    )
    expect(status()).toHaveClass('text-xs', 'min-h-6')
  })

  it('is the roomier size otherwise', () => {
    render(<PendingLine />)
    expect(status()).toHaveClass('text-ui-small', 'min-h-[27.5px]')
  })
})

describe('PendingLine, the library wording', () => {
  it('says something new at 5 s and again at 10 s', () => {
    render(<PendingLine />)
    wait(200)
    expect(status()).toHaveTextContent('Working on it…')
    wait(4_799)
    expect(status()).toHaveTextContent('Working on it…')
    wait(1)
    expect(status()).toHaveTextContent('Still working on it…')
    wait(4_999)
    expect(status()).toHaveTextContent('Still working on it…')
    wait(1)
    expect(status()).toHaveTextContent('This is taking longer than usual…')
    wait(60_000)
    expect(status()).toHaveTextContent('This is taking longer than usual…')
  })
})

describe('PendingLine, your own words', () => {
  it('says a string throughout, however long the wait', () => {
    render(<PendingLine label="Reading your files…" />)
    wait(200)
    expect(status()).toHaveTextContent('Reading your files…')
    wait(30_000)
    expect(status()).toHaveTextContent('Reading your files…')
  })

  it('says each step from its own moment', () => {
    render(
      <PendingLine
        label={[
          { text: 'Looking it up…' },
          { after: 3, text: 'Still looking…' },
          { after: 12, text: 'Almost there, thank you for waiting…' },
        ]}
      />,
    )
    wait(200)
    expect(status()).toHaveTextContent('Looking it up…')
    wait(2_800)
    expect(status()).toHaveTextContent('Still looking…')
    wait(9_000)
    expect(status()).toHaveTextContent('Almost there, thank you for waiting…')
  })

  it('reads steps in `after` order, however they are listed', () => {
    render(<PendingLine label={[{ after: 6, text: 'Second' }, { text: 'First' }]} />)
    wait(200)
    expect(status()).toHaveTextContent('First')
    wait(5_800)
    expect(status()).toHaveTextContent('Second')
  })

  it('lets the later of two steps with the same moment have it', () => {
    render(
      <PendingLine
        label={[
          { after: 2, text: 'Earlier listed' },
          { after: 2, text: 'Later listed' },
          { text: 'First' },
        ]}
      />,
    )
    wait(200)
    expect(status()).toHaveTextContent('First')
    wait(1_800)
    expect(status()).toHaveTextContent('Later listed')
  })

  it('says a node as it is', () => {
    render(<PendingLine label={[{ text: <b data-testid="mine">Working</b> }]} />)
    wait(200)
    expect(screen.getByTestId('mine')).toHaveTextContent('Working')
  })

  it('shows its one step from the start when that step names a later moment', () => {
    render(<PendingLine label={[{ after: 8, text: 'Only one' }]} />)
    wait(200)
    expect(status()).toHaveTextContent('Only one')
  })

  it('does not restart its clock when the same timings are passed as a new list', () => {
    const steps = (): PendingLineProps['label'] => [{ text: 'Early' }, { after: 5, text: 'Late' }]
    const { rerender } = render(<PendingLine label={steps()} />)
    wait(4_000)
    rerender(<PendingLine label={steps()} />)
    wait(999)
    expect(status()).toHaveTextContent('Early')
    wait(1)
    expect(status()).toHaveTextContent('Late')
  })

  it('follows a change to the words without waiting for the clock', () => {
    const { rerender } = render(<PendingLine label="One" />)
    wait(200)
    rerender(<PendingLine label="Two" />)
    expect(status()).toHaveTextContent('Two')
  })

  it('settles on the last step a shorter list has, if it shrinks after a later step showed', () => {
    const { rerender } = render(<PendingLine />)
    wait(10_000)
    expect(status()).toHaveTextContent('This is taking longer than usual…')
    rerender(<PendingLine label={[{ text: 'Short' }]} />)
    expect(status()).toHaveTextContent('Short')
  })
})

describe('PendingLine, when there is nothing to say', () => {
  it.each([
    ['null', null],
    ['false', false],
    ['an empty string', ''],
    ['an empty list', []],
  ] as const)('shows nothing, and holds no place, for %s', (_name, label) => {
    const { container } = render(<PendingLine label={label} />)
    wait(60_000)
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
  })
})
