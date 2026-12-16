import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GlassDots } from './glass-dots'

type Run = { cancel: ReturnType<typeof vi.fn> }
let animate: ReturnType<typeof vi.fn>
let runs: Run[]

function reducedMotion(on: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

beforeEach(() => {
  runs = []
  animate = vi.fn(() => {
    const run = { cancel: vi.fn() }
    runs.push(run)
    return run
  })
  Element.prototype.animate = animate as unknown as typeof Element.prototype.animate
  reducedMotion(false)
})
afterEach(() => {
  vi.unstubAllGlobals()
  // jsdom has no `animate`; leave it that way for the other tests.
  delete (Element.prototype as { animate?: unknown }).animate
})

const dots = (container: HTMLElement) => container.querySelector('[data-glass-dots]') as HTMLElement
const layers = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>('[data-layer]'),
]

describe('GlassDots', () => {
  it('is decoration: hidden from assistive tech, and out of the way of the pointer', () => {
    const { container } = render(<GlassDots />)
    expect(dots(container)).toHaveAttribute('aria-hidden', 'true')
    expect(dots(container)).toHaveClass('pointer-events-none', 'absolute', 'inset-0')
    expect(dots(container).textContent).toBe('')
  })

  it('draws three layers: the lattice, the lattice shifted half a tile, and a sparse warm one', () => {
    const { container } = render(<GlassDots />)
    const [a, b, c] = layers(container)
    expect(layers(container).map((l) => l.dataset.layer)).toEqual(['a', 'b', 'c'])
    expect(a.style.backgroundSize).toBe('30px 60px')
    expect(a.style.backgroundPosition).toBe('0px 0px')
    expect(b.style.backgroundSize).toBe('30px 60px')
    expect(b.style.backgroundPosition).toBe('15px 30px')
    expect(c.style.backgroundSize).toBe('90px 120px')
    expect(c.style.backgroundPosition).toBe('45px 60px')
  })

  it('halves the tile for a small rectangle', () => {
    const { container } = render(<GlassDots scale="small" />)
    const [a, b, c] = layers(container)
    expect(a.style.backgroundSize).toBe('15px 30px')
    expect(b.style.backgroundPosition).toBe('7.5px 15px')
    expect(c.style.backgroundSize).toBe('45px 60px')
  })

  it('marks which way the light is revealed, and takes a class', () => {
    const { container, rerender } = render(<GlassDots className="dark:hidden" />)
    expect(dots(container)).toHaveAttribute('data-glass-dots', 'corner')
    expect(dots(container)).toHaveClass('dark:hidden')
    rerender(<GlassDots reveal="pool" />)
    expect(dots(container)).toHaveAttribute('data-glass-dots', 'pool')
  })

  it('pulses each layer on its own beat, slowly for the pool', () => {
    render(<GlassDots reveal="pool" />)
    expect(animate).toHaveBeenCalledTimes(3)
    const options = animate.mock.calls.map(([, o]) => o as KeyframeAnimationOptions)
    expect(options.map((o) => o.duration)).toEqual([8042, 11435, 15959])
    expect(options.every((o) => o.iterations === Infinity)).toBe(true)
    // Started part way through, and not all at the same point.
    const delays = options.map((o) => o.delay as number)
    expect(delays.every((d) => d < 0)).toBe(true)
    expect(new Set(delays).size).toBe(3)
  })

  it('pulses quicker for the corner', () => {
    render(<GlassDots reveal="corner" />)
    const options = animate.mock.calls.map(([, o]) => o as KeyframeAnimationOptions)
    expect(options.map((o) => o.duration)).toEqual([5027, 7150, 9978])
  })

  it('beats twice as fast when busy, as on a page that is loading', () => {
    render(<GlassDots reveal="pool" pace="busy" />)
    const options = animate.mock.calls.map(([, o]) => o as KeyframeAnimationOptions)
    // 2π × 640, 910 and 1270 ms, which are the ones the design's loading band is drawn with.
    expect(options.map((o) => o.duration)).toEqual([4021, 5718, 7980])
  })

  it('says which pace it has, and starts again when the pace changes', () => {
    const { container, rerender } = render(<GlassDots />)
    expect(dots(container)).toHaveAttribute('data-pace', 'calm')
    rerender(<GlassDots pace="busy" />)
    expect(dots(container)).toHaveAttribute('data-pace', 'busy')
    expect(runs).toHaveLength(6)
    expect(runs.slice(0, 3).every((r) => r.cancel.mock.calls.length === 1)).toBe(true)
  })

  it('runs the pulse from dim to bright and back, so that it loops without a jump', () => {
    render(<GlassDots />)
    const keyframes = animate.mock.calls[0][0] as Keyframe[]
    expect(keyframes.map((k) => k.opacity)).toEqual([0, 1, 0])
  })

  it('stands still under reduced motion: half bright, nothing started', () => {
    reducedMotion(true)
    const { container } = render(<GlassDots />)
    expect(animate).not.toHaveBeenCalled()
    expect(layers(container).map((l) => l.style.opacity)).toEqual(['0.5', '0.5', '0.5'])
  })

  it('stops and starts again when reduced motion is turned on, and when the reveal changes', () => {
    const { rerender, unmount } = render(<GlassDots reveal="pool" />)
    expect(runs).toHaveLength(3)
    rerender(<GlassDots reveal="corner" />)
    expect(runs.slice(0, 3).every((r) => r.cancel.mock.calls.length === 1)).toBe(true)
    expect(runs).toHaveLength(6)
    unmount()
    expect(runs.slice(3).every((r) => r.cancel.mock.calls.length === 1)).toBe(true)
  })

  it('draws, still, where the browser cannot animate', () => {
    delete (Element.prototype as { animate?: unknown }).animate
    const { container } = render(<GlassDots />)
    expect(layers(container)).toHaveLength(3)
  })
})
