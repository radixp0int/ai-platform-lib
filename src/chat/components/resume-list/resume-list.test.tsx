import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ResumeList } from './resume-list'
import type { ResumeItem } from './types'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const ITEMS: ResumeItem[] = [
  { id: 'a', title: 'Renewal terms', sub: 'Waiting on legal', href: '/chats/a', when: '09:14' },
  { id: 'b', title: 'Vendor audit', href: '/chats/b' },
  { id: 'c', title: 'Budget plan', href: '/chats/c', when: 'Yesterday' },
]

describe('ResumeList', () => {
  it('lists the chats under a heading, each a link that opens it again', () => {
    render(<ResumeList items={ITEMS} />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'Pick up where you left off' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Renewal terms/ })).toHaveAttribute('href', '/chats/a')
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })

  it('shows a line under the title and a time only for the rows that have them', () => {
    render(<ResumeList items={ITEMS} />)
    expect(screen.getByText('Waiting on legal')).toBeInTheDocument()
    expect(screen.getByText('09:14')).toBeInTheDocument()
    expect(screen.getByText('Yesterday')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vendor audit' })).toBeInTheDocument()
  })

  it('takes another heading and its own glyph for each row', () => {
    render(
      <ResumeList
        items={ITEMS}
        heading="Recent"
        icon={(item) => <i data-testid={`icon-${item.id}`} />}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Recent' })).toBeInTheDocument()
    expect(screen.getByTestId('icon-b')).toBeInTheDocument()
  })

  it('draws the assistant’s avatar by default', () => {
    const { container } = render(<ResumeList items={ITEMS} />)
    expect(container.querySelectorAll('li svg, li [data-avatar]').length).toBeGreaterThan(0)
  })
})

describe('ResumeList fit', () => {
  // Each row is 50px tall, stacked; the box is as tall as the test says.
  function measure(clientHeight: number) {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(50)
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.tagName === 'LI' ? [...this.parentElement!.children].indexOf(this) * 50 : 0
    })
  }
  const hidden = () =>
    screen
      .getAllByRole('listitem', { hidden: true })
      .map((li) => li.classList.contains('invisible'))

  it('shows every row when they all fit', () => {
    measure(1000)
    render(<ResumeList items={ITEMS} fit />)
    expect(hidden()).toEqual([false, false, false])
  })

  it('shows only the rows that fit whole, keeping the rest in place but invisible', () => {
    measure(120)
    render(<ResumeList items={ITEMS} fit />)
    expect(hidden()).toEqual([false, false, true])
  })

  it('hides the heading too when not even one row fits', () => {
    measure(10)
    const { container } = render(<ResumeList items={ITEMS} fit />)
    expect(hidden()).toEqual([true, true, true])
    expect(container.firstElementChild).toHaveClass('invisible')
  })

  it('does not measure when it is not asked to fit', () => {
    measure(10)
    const { container } = render(<ResumeList items={ITEMS} />)
    expect(hidden()).toEqual([false, false, false])
    expect(container.firstElementChild).not.toHaveClass('invisible')
  })

  it('measures again when the box or its list changes size', () => {
    measure(1000)
    const observed: Element[] = []
    let notify: () => void = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          notify = cb
        }
        observe(el: Element) {
          observed.push(el)
        }
        disconnect() {}
      },
    )
    render(<ResumeList items={ITEMS} fit />)
    expect(observed.map((e) => e.tagName)).toEqual(['SECTION', 'UL'])
    expect(hidden()).toEqual([false, false, false])
    measure(120)
    act(() => notify())
    expect(hidden()).toEqual([false, false, true])
  })

  it('copes where there is no ResizeObserver', () => {
    measure(120)
    vi.stubGlobal('ResizeObserver', undefined)
    render(<ResumeList items={ITEMS} fit />)
    expect(hidden()).toEqual([false, false, true])
  })
})
