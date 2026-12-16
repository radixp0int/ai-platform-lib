import { render } from '@testing-library/react'
import { useRef } from 'react'
import { describe, expect, it } from 'vitest'
import { useWheelToHorizontal } from './useWheelToHorizontal'

function Rail() {
  const ref = useRef<HTMLDivElement>(null)
  useWheelToHorizontal(ref)
  return <div ref={ref} data-testid="rail" />
}

/** A rail 100px wide holding 300px, scrolled to `left`. */
function rail(left: number, { scrollWidth = 300 } = {}) {
  const el = render(<Rail />).container.firstElementChild as HTMLElement
  Object.defineProperty(el, 'scrollWidth', { configurable: true, value: scrollWidth })
  Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 })
  el.scrollLeft = left
  return el
}

function wheel(el: HTMLElement, init: WheelEventInit) {
  const event = new WheelEvent('wheel', { cancelable: true, bubbles: true, ...init })
  el.dispatchEvent(event)
  return event
}

describe('useWheelToHorizontal', () => {
  it('turns a wheel mouse’s vertical delta into sideways scrolling', () => {
    const el = rail(50)
    const event = wheel(el, { deltaY: 40 })
    expect(event.defaultPrevented).toBe(true)
    expect(el.scrollLeft).toBe(90)
  })

  it('leaves a trackpad’s own sideways swipe alone', () => {
    const el = rail(50)
    expect(wheel(el, { deltaX: 30, deltaY: 5 }).defaultPrevented).toBe(false)
    expect(el.scrollLeft).toBe(50)
  })

  it('does nothing when the strip does not overflow', () => {
    const el = rail(0, { scrollWidth: 100 })
    expect(wheel(el, { deltaY: 40 }).defaultPrevented).toBe(false)
  })

  it('lets the gesture through at either end, so the page can take it', () => {
    expect(wheel(rail(0), { deltaY: -40 }).defaultPrevented).toBe(false)
    expect(wheel(rail(200), { deltaY: 40 }).defaultPrevented).toBe(false)
  })

  it('stops listening when it unmounts', () => {
    const { container, unmount } = render(<Rail />)
    const el = container.firstElementChild as HTMLElement
    Object.defineProperty(el, 'scrollWidth', { configurable: true, value: 300 })
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: 100 })
    unmount()
    expect(wheel(el, { deltaY: 40 }).defaultPrevented).toBe(false)
  })
})
