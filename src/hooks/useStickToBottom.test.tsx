import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStickToBottom } from './useStickToBottom'

// jsdom lays nothing out, so the geometry the hook reads is the test's to give.
const geo = { scrollHeight: 1000, clientHeight: 400 }
const tops = new WeakMap<Element, number>()

// What the hook asked the observer to watch, so a test can say "it grew".
type FakeObserver = { callback: () => void; disconnected: boolean }
let observers: FakeObserver[] = []

beforeEach(() => {
  geo.scrollHeight = 1000
  geo.clientHeight = 400
  observers = []
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => geo.scrollHeight)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => geo.clientHeight)
  vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
    return tops.get(this) ?? 0
  })
  vi.spyOn(Element.prototype, 'scrollTop', 'set').mockImplementation(function (
    this: Element,
    value: number,
  ) {
    tops.set(this, value)
  })
  class Observer implements FakeObserver {
    disconnected = false
    callback: () => void
    constructor(callback: () => void) {
      this.callback = callback
      observers.push(this)
    }
    observe() {}
    unobserve() {}
    disconnect() {
      this.disconnected = true
    }
  }
  vi.stubGlobal('ResizeObserver', Observer)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function Harness({
  threshold,
  follow,
  smooth,
}: {
  threshold?: number
  follow?: boolean
  smooth?: boolean
}) {
  const { containerRef, contentRef, atBottom, scrollToBottom } = useStickToBottom({
    threshold,
    follow,
  })
  return (
    <div ref={containerRef} data-testid="box">
      <div ref={contentRef}>content</div>
      <button type="button" onClick={() => scrollToBottom({ smooth })}>
        down
      </button>
      <span data-testid="state">{atBottom ? 'bottom' : 'away'}</span>
    </div>
  )
}

const box = () => screen.getByTestId('box')
const state = () => screen.getByTestId('state').textContent
const scrollTo = (top: number) => {
  tops.set(box(), top)
  fireEvent.scroll(box())
}
const grow = (to: number) => {
  geo.scrollHeight = to
  act(() => observers.forEach((o) => o.callback()))
}

describe('useStickToBottom', () => {
  it('starts at the bottom, and goes there', () => {
    render(<Harness />)
    expect(state()).toBe('bottom')
    expect(box().scrollTop).toBe(1000)
  })

  it('follows content that grows while the reader is at the bottom', () => {
    render(<Harness />)
    grow(1500)
    expect(box().scrollTop).toBe(1500)
    grow(1800)
    expect(box().scrollTop).toBe(1800)
  })

  it('stops following when the reader scrolls up, and starts again when they come back', () => {
    render(<Harness />)
    scrollTo(100)
    expect(state()).toBe('away')
    grow(1500)
    expect(box().scrollTop).toBe(100)
    // Back within the threshold of the bottom: 1500 - 1000 - 400 = 100 <= 120.
    scrollTo(1000)
    expect(state()).toBe('bottom')
    grow(1700)
    expect(box().scrollTop).toBe(1700)
  })

  it('does not take a big jump in content for the reader scrolling away', () => {
    render(<Harness />)
    // A diagram lands and adds far more than the threshold in one step; the
    // scroll event queued by the last follow arrives before the observer does.
    geo.scrollHeight = 3000
    scrollTo(1000)
    expect(state()).toBe('bottom')
  })

  it('honours the threshold it is given', () => {
    render(<Harness threshold={10} />)
    // 1000 - 500 - 400 = 100: near enough by default, not by 10.
    scrollTo(500)
    expect(state()).toBe('away')
  })

  it('goes back to the bottom on request and follows again', () => {
    render(<Harness />)
    scrollTo(0)
    expect(state()).toBe('away')
    fireEvent.click(screen.getByRole('button', { name: 'down' }))
    expect(state()).toBe('bottom')
    expect(box().scrollTop).toBe(1000)
    grow(1200)
    expect(box().scrollTop).toBe(1200)
  })

  it('leaves the container’s own smooth scrolling off for the jump, then puts it back', () => {
    render(<Harness />)
    box().style.scrollBehavior = 'smooth'
    scrollTo(0)
    fireEvent.click(screen.getByRole('button', { name: 'down' }))
    expect(box().style.scrollBehavior).toBe('smooth')
  })

  describe('a smooth jump', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo
    })
    afterEach(() => {
      Reflect.deleteProperty(Element.prototype, 'scrollTo')
    })

    it('animates, waits for it to land, then catches up with one jump', () => {
      render(<Harness smooth />)
      scrollTo(0)
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      expect(Element.prototype.scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'smooth' })
      // Content arriving mid-animation does not scroll the container.
      grow(1400)
      expect(box().scrollTop).toBe(0)
      act(() => {
        vi.advanceTimersByTime(600)
      })
      expect(box().scrollTop).toBe(1400)
    })

    it('does not catch up if the reader scrolled away while it landed', () => {
      render(<Harness smooth />)
      scrollTo(300)
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      // Upward from where the last scroll left it: the reader taking over.
      scrollTo(10)
      act(() => {
        vi.advanceTimersByTime(600)
      })
      expect(state()).toBe('away')
      expect(box().scrollTop).toBe(10)
    })

    it('jumps instead when the reader prefers reduced motion', () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query) => ({ matches: true, media: query }) as MediaQueryList,
      )
      render(<Harness smooth />)
      scrollTo(0)
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
      expect(box().scrollTop).toBe(1000)
    })

    it('drops the wait for an earlier jump when another one starts', () => {
      render(<Harness smooth />)
      scrollTo(0)
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      expect(vi.getTimerCount()).toBe(1)
    })

    it('clears the wait when it unmounts', () => {
      const { unmount } = render(<Harness smooth />)
      fireEvent.click(screen.getByRole('button', { name: 'down' }))
      expect(vi.getTimerCount()).toBe(1)
      unmount()
      expect(vi.getTimerCount()).toBe(0)
    })
  })

  describe('with nothing to follow', () => {
    it('stays at the top and lets content grow below it', () => {
      render(<Harness follow={false} />)
      expect(box().scrollTop).toBe(0)
      grow(1500)
      expect(box().scrollTop).toBe(0)
    })

    it('goes to the bottom once there is something to follow', () => {
      const { rerender } = render(<Harness follow={false} />)
      rerender(<Harness follow />)
      expect(box().scrollTop).toBe(1000)
      grow(1300)
      expect(box().scrollTop).toBe(1300)
    })
  })

  it('stops watching when it unmounts', () => {
    const { unmount } = render(<Harness />)
    unmount()
    expect(observers.every((o) => o.disconnected)).toBe(true)
  })
})
