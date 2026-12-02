import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PillList } from './pill-list'
import type { PillListItem } from './types'

const item = (id: string, extra: Partial<PillListItem> = {}): PillListItem => ({
  id,
  label: id,
  ...extra,
})
const ITEMS = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'].map((id) => item(id))

// The first child of each item is its pill; the count's item also holds a hidden description.
const shownLabels = () =>
  screen.getAllByRole('listitem').map((li) => li.firstElementChild!.textContent)
const count = () => screen.getByRole('button', { name: /more|hidden/ })

describe('PillList', () => {
  it('draws what it is given for an empty list, or nothing', () => {
    const { container, rerender } = render(<PillList items={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<PillList items={[]} empty={<span>No tags</span>} />)
    expect(screen.getByText('No tags')).toBeInTheDocument()
  })

  it('shows three pills and folds the rest into a count', () => {
    render(<PillList items={ITEMS} label="Tags" />)
    expect(screen.getByRole('list', { name: 'Tags' })).toBeInTheDocument()
    expect(shownLabels()).toEqual(['alpha', 'beta', 'gamma', '+2'])
    expect(count()).toHaveAccessibleName('2 more')
  })

  it('shows them all when they fit, with no count', () => {
    render(<PillList items={ITEMS.slice(0, 3)} />)
    expect(shownLabels()).toEqual(['alpha', 'beta', 'gamma'])
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('takes the number to show: none, some or all', () => {
    const { rerender } = render(<PillList items={ITEMS} max={0} />)
    expect(shownLabels()).toEqual(['+5'])
    rerender(<PillList items={ITEMS} max={1} />)
    expect(shownLabels()).toEqual(['alpha', '+4'])
    rerender(<PillList items={ITEMS} max={Infinity} />)
    expect(shownLabels()).toEqual(['alpha', 'beta', 'gamma', 'delta', 'epsilon'])
  })

  it('rounds a fraction down, makes a negative zero, and takes NaN as the default', () => {
    const { rerender } = render(<PillList items={ITEMS} max={1.9} />)
    expect(shownLabels()).toEqual(['alpha', '+4'])
    rerender(<PillList items={ITEMS} max={-4} />)
    expect(shownLabels()).toEqual(['+5'])
    rerender(<PillList items={ITEMS} max={Number.NaN} />)
    expect(shownLabels()).toEqual(['alpha', 'beta', 'gamma', '+2'])
  })

  it('stops the count at its cap, and words the count as it is told to', () => {
    const many = Array.from({ length: 120 }, (_, i) => item(`t${i}`))
    const { rerender } = render(<PillList items={many} max={0} />)
    expect(count()).toHaveTextContent('99+')
    rerender(
      <PillList items={many} max={0} overflowCap={150} overflowLabel={(n) => `${n} hidden`} />,
    )
    expect(count()).toHaveTextContent('+120')
    expect(count()).toHaveAccessibleName('120 hidden')
  })

  it('draws the count the other way round from the tags', () => {
    const { rerender } = render(<PillList items={ITEMS} />)
    expect(count().className).toContain('border-ink-soft/35')
    rerender(<PillList items={ITEMS} variant="outline" />)
    expect(count().className).toContain('bg-ink-soft/12')
  })

  it('takes a tone for the list, and another for one pill, plus an icon', () => {
    render(
      <PillList
        items={[item('a', { tone: 'danger', leadingIcon: <svg data-testid="icon" /> }), item('b')]}
        tone="success"
        size="md"
        className="mine"
      />,
    )
    const pills = screen.getAllByRole('listitem').map((li) => li.firstElementChild!)
    expect(pills[0]).toHaveClass('bg-danger/12')
    expect(pills[1]).toHaveClass('bg-success-surface', 'h-8')
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByRole('list')).toHaveClass('mine')
  })

  it('names the hidden pills for a screen reader when they are plain text', () => {
    const { rerender } = render(<PillList items={ITEMS} />)
    expect(count()).toHaveAccessibleDescription('delta, epsilon')
    rerender(
      <PillList
        items={[...ITEMS.slice(0, 3), item('x', { label: <b>Bold</b> }), item('y', { label: 'y' })]}
      />,
    )
    expect(count()).not.toHaveAttribute('aria-describedby')
  })
})

describe('PillList card', () => {
  const card = () => document.querySelector('[data-pill-list-card]')

  it('opens the hidden pills when the count is pressed, and closes on a second press', () => {
    render(<PillList items={ITEMS} />)
    expect(card()).toBeNull()
    fireEvent.click(count())
    expect(count()).toHaveAttribute('aria-expanded', 'true')
    expect(card()).toHaveTextContent('deltaepsilon')
    fireEvent.click(count())
    expect(card()).toBeNull()
  })

  it('stays open for a press inside the list or the card, and closes on one elsewhere', () => {
    render(
      <>
        <PillList items={ITEMS} />
        <button type="button">Elsewhere</button>
      </>,
    )
    fireEvent.click(count())
    fireEvent.pointerDown(screen.getByText('alpha'))
    fireEvent.pointerDown(card()!)
    expect(card()).not.toBeNull()
    fireEvent.pointerDown(document)
    expect(card()).not.toBeNull()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(card()).toBeNull()
  })

  it('closes on Escape, and leaves other keys alone', () => {
    render(<PillList items={ITEMS} />)
    fireEvent.click(count())
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(card()).not.toBeNull()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(card()).toBeNull()
  })

  it('draws no card at all when nothing is hidden', () => {
    render(<PillList items={ITEMS.slice(0, 2)} />)
    expect(card()).toBeNull()
  })
})

describe('PillList hover', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const card = () => document.querySelector('[data-pill-list-card]')
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms)
    })

  it('opens when the pointer rests on the list, and closes soon after it leaves', () => {
    render(<PillList items={ITEMS} />)
    const list = screen.getByRole('list')
    fireEvent.pointerEnter(list, { pointerType: 'mouse' })
    wait(180)
    expect(card()).not.toBeNull()
    fireEvent.pointerLeave(list)
    wait(140)
    expect(card()).toBeNull()
  })

  it('does not open for a touch', () => {
    render(<PillList items={ITEMS} />)
    fireEvent.pointerEnter(screen.getByRole('list'), { pointerType: 'touch' })
    wait(500)
    expect(card()).toBeNull()
  })

  it('does not open for a pointer that cannot hover', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    render(<PillList items={ITEMS} />)
    fireEvent.pointerEnter(screen.getByRole('list'), { pointerType: 'mouse' })
    wait(500)
    expect(card()).toBeNull()
  })

  it('stays open while the pointer is on the card', () => {
    render(<PillList items={ITEMS} />)
    const list = screen.getByRole('list')
    fireEvent.pointerEnter(list, { pointerType: 'mouse' })
    wait(180)
    fireEvent.pointerLeave(list)
    fireEvent.pointerEnter(card()!.parentElement!.parentElement!)
    wait(500)
    expect(card()).not.toBeNull()
  })

  it('closes when the list is pressed, and does not reopen under the same pointer', () => {
    render(<PillList items={ITEMS} />)
    const list = screen.getByRole('list')
    fireEvent.pointerEnter(list, { pointerType: 'mouse' })
    wait(180)
    fireEvent.pointerDown(list)
    expect(card()).toBeNull()
    fireEvent.pointerEnter(list, { pointerType: 'mouse' })
    wait(500)
    expect(card()).toBeNull()
  })

  it('closes on Escape', () => {
    render(<PillList items={ITEMS} />)
    fireEvent.pointerEnter(screen.getByRole('list'), { pointerType: 'mouse' })
    wait(180)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(card()).toBeNull()
  })

  it('opens one card at a time', () => {
    render(
      <>
        <PillList items={ITEMS} label="First" />
        <PillList items={ITEMS} label="Second" />
      </>,
    )
    fireEvent.pointerEnter(screen.getByRole('list', { name: 'First' }), { pointerType: 'mouse' })
    wait(180)
    fireEvent.pointerEnter(screen.getByRole('list', { name: 'Second' }), { pointerType: 'mouse' })
    wait(180)
    expect(document.querySelectorAll('[data-pill-list-card]')).toHaveLength(1)
  })

  it('opens on a keyboard focus, and closes on blur', () => {
    const real = Element.prototype.matches
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, s: string) {
      return s === ':focus-visible' ? true : real.call(this, s)
    })
    render(<PillList items={ITEMS} />)
    fireEvent.focus(count())
    wait(0)
    expect(card()).not.toBeNull()
    fireEvent.blur(count())
    expect(card()).toBeNull()
  })

  it('does not open on a focus that is not from the keyboard', () => {
    const real = Element.prototype.matches
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, s: string) {
      return s === ':focus-visible' ? false : real.call(this, s)
    })
    render(<PillList items={ITEMS} />)
    fireEvent.focus(count())
    wait(0)
    expect(card()).toBeNull()
  })
})
