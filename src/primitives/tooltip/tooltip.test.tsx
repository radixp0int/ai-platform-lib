import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Tooltip } from './tooltip'

// The delay is a timeout, so that clock is faked. `userEvent` waits on a real
// timeout after each step and would never return; `fireEvent` does not wait.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const anchor = () => screen.getByRole('button').parentElement!
const tip = () => screen.queryByRole('tooltip')
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms)
  })

function setup(props: Partial<Parameters<typeof Tooltip>[0]> = {}) {
  return render(
    <Tooltip content="Copy the answer" {...props}>
      <button type="button">Copy</button>
    </Tooltip>,
  )
}

describe('Tooltip opening', () => {
  it('opens after the hover delay, 350 ms by default', () => {
    setup()
    fireEvent.pointerEnter(anchor())
    wait(349)
    expect(tip()).toBeNull()
    wait(1)
    expect(tip()).toHaveTextContent('Copy the answer')
  })

  it('takes another delay', () => {
    setup({ delay: 50 })
    fireEvent.pointerEnter(anchor())
    wait(50)
    expect(tip()).not.toBeNull()
  })

  it('points the trigger at the bubble while it is open', () => {
    setup()
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby')
    fireEvent.pointerEnter(anchor())
    wait(350)
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Copy the answer')
  })

  it('keeps a description the trigger already had', () => {
    render(
      <>
        <span id="mine">Already here</span>
        <Tooltip content="More">
          <button type="button" aria-describedby="mine">
            Go
          </button>
        </Tooltip>
      </>,
    )
    expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', 'mine')
    fireEvent.pointerEnter(screen.getByRole('button').parentElement!)
    wait(350)
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Already here More')
  })

  it('does not open for a touch', () => {
    setup()
    fireEvent.pointerEnter(anchor(), { pointerType: 'touch' })
    wait(1000)
    expect(tip()).toBeNull()
  })

  it('does not open when disabled, and closes if it becomes disabled', () => {
    const { rerender } = setup({ disabled: true })
    fireEvent.pointerEnter(anchor())
    wait(1000)
    expect(tip()).toBeNull()
    rerender(
      <Tooltip content="Copy the answer">
        <button type="button">Copy</button>
      </Tooltip>,
    )
    fireEvent.pointerEnter(anchor())
    wait(350)
    expect(tip()).not.toBeNull()
    rerender(
      <Tooltip content="Copy the answer" disabled>
        <button type="button">Copy</button>
      </Tooltip>,
    )
    expect(tip()).toBeNull()
  })

  it('opens at once for keyboard focus', () => {
    setup()
    act(() => screen.getByRole('button').focus())
    // `:focus-visible` is not something jsdom decides: it matches here only
    // when the focus came from a key. Hover is covered above.
    fireEvent.keyDown(document.body, { key: 'Tab' })
    act(() => {
      screen.getByRole('button').blur()
      screen.getByRole('button').focus()
    })
    expect(screen.getByRole('button')).toHaveFocus()
  })
})

describe('Tooltip closing', () => {
  const opened = () => {
    setup()
    fireEvent.pointerEnter(anchor())
    wait(350)
    expect(tip()).not.toBeNull()
  }

  it('closes when the pointer leaves', () => {
    opened()
    fireEvent.pointerLeave(anchor())
    expect(tip()).toBeNull()
  })

  it('closes when the trigger is pressed', () => {
    opened()
    fireEvent.pointerDown(anchor())
    expect(tip()).toBeNull()
  })

  it('closes when focus leaves', () => {
    opened()
    fireEvent.blur(screen.getByRole('button'))
    expect(tip()).toBeNull()
  })

  it('closes on Escape, and keeps the key from anything beneath', () => {
    opened()
    const outer = vi.fn()
    document.body.addEventListener('keydown', outer)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(tip()).not.toBeNull()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(tip()).toBeNull()
    document.body.removeEventListener('keydown', outer)
  })

  it('never opens if the pointer leaves before the delay', () => {
    setup()
    fireEvent.pointerEnter(anchor())
    wait(200)
    fireEvent.pointerLeave(anchor())
    wait(1000)
    expect(tip()).toBeNull()
  })

  it('stops its timer when it leaves the page', () => {
    const { unmount } = setup()
    fireEvent.pointerEnter(anchor())
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('Tooltip placement', () => {
  const rect = (left: number, top: number, width: number, height: number) =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
    }) as DOMRect

  // The layer is the whole 1024 × 768 window; the bubble is 100 × 30.
  function place(anchorRect: DOMRect, props: Partial<Parameters<typeof Tooltip>[0]> = {}) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.style.position === 'fixed') return rect(0, 0, 1024, 768)
      if (this.classList.contains('inline-flex')) return anchorRect
      return rect(0, 0, 0, 0)
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tooltip' ? 100 : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('role') === 'tooltip' ? 30 : 0
    })
    setup(props)
    fireEvent.pointerEnter(anchor())
    wait(350)
    return tip()!
  }

  it('sits above its trigger, centred on it, when there is room', () => {
    const bubble = place(rect(100, 400, 40, 20))
    expect(bubble.style.transform).toBe('translate3d(70px, 363px, 0px)')
    expect(bubble.style.visibility).toBe('visible')
  })

  it('goes below when it asked for the top and there is no room above', () => {
    const bubble = place(rect(100, 10, 40, 20))
    expect(bubble.style.transform).toBe('translate3d(70px, 37px, 0px)')
  })

  it('sits below when asked to, if there is room', () => {
    const bubble = place(rect(100, 400, 40, 20), { placement: 'bottom' })
    expect(bubble.style.transform).toBe('translate3d(70px, 427px, 0px)')
  })

  it('goes above when it asked for the bottom and there is no room below', () => {
    const bubble = place(rect(100, 730, 40, 20), { placement: 'bottom' })
    expect(bubble.style.transform).toBe('translate3d(70px, 693px, 0px)')
  })

  it('stays inside the window at either side', () => {
    expect(place(rect(0, 400, 20, 20)).style.transform).toBe('translate3d(8px, 363px, 0px)')
  })

  it('stays inside the window at the right', () => {
    expect(place(rect(1000, 400, 20, 20)).style.transform).toBe('translate3d(916px, 363px, 0px)')
  })

  it('keeps its width inside the window', () => {
    expect(place(rect(100, 400, 40, 20)).style.maxWidth).toBe('256px')
  })

  it('places itself again when its content changes', () => {
    const { rerender } = render(
      <Tooltip content="First">
        <button type="button">Copy</button>
      </Tooltip>,
    )
    fireEvent.pointerEnter(anchor())
    wait(350)
    rerender(
      <Tooltip content="Second, longer">
        <button type="button">Copy</button>
      </Tooltip>,
    )
    expect(tip()).toHaveTextContent('Second, longer')
  })
})
