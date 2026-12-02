import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGlassLight, type GlassLightMode } from './useGlassLight'

/** The frames the test hands out by hand: each is a callback asked for and not yet run. */
let frames: Map<number, FrameRequestCallback>
let nextFrame: number
let clock: number

/** Runs the next frame `ms` after the last. */
function advance(ms: number) {
  clock += ms
  const due = [...frames]
  frames.clear()
  act(() => due.forEach(([, callback]) => callback(clock)))
}

function reducedMotion(on: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: on && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

type Watcher = { callback: IntersectionObserverCallback; disconnect: () => void }
let watchers: Watcher[]

beforeEach(() => {
  frames = new Map()
  nextFrame = 1
  clock = 1000
  watchers = []
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(nextFrame, callback)
    return nextFrame++
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      disconnect = vi.fn()
      observe = vi.fn()
      constructor(callback: IntersectionObserverCallback) {
        watchers.push({ callback, disconnect: this.disconnect })
      }
    },
  )
  reducedMotion(false)
})
afterEach(() => vi.unstubAllGlobals())

function Band({ mode = 'follow' }: { mode?: GlassLightMode | false }) {
  const light = useGlassLight<HTMLDivElement, HTMLElement>(mode)
  return (
    <div
      ref={light.rootRef}
      data-testid="root"
      onPointerMove={light.onPointerMove}
      onPointerLeave={light.onPointerLeave}
    >
      <header ref={light.bandRef} data-testid="band" />
    </div>
  )
}

const BOX = { left: 0, top: 0, width: 1000, height: 200, right: 1000, bottom: 200, x: 0, y: 0 }
function place(band: HTMLElement) {
  band.getBoundingClientRect = () => ({ ...BOX, toJSON: () => ({}) })
}

const at = (root: HTMLElement) => ({
  x: parseFloat(root.style.getPropertyValue('--glass-x')),
  y: parseFloat(root.style.getPropertyValue('--glass-y')),
})

describe('useGlassLight', () => {
  it('writes the pool’s resting place at once, then drifts on its own as frames come', () => {
    const { getByTestId } = render(<Band />)
    const root = getByTestId('root')
    expect(root.style.getPropertyValue('--glass-x')).toBe('63.8%')
    expect(root.style.getPropertyValue('--glass-y')).toBe('45.4%')
    const before = at(root)
    for (let i = 0; i < 30; i++) advance(20)
    expect(at(root)).not.toEqual(before)
  })

  it('follows the pointer over the band', () => {
    const { getByTestId } = render(<Band />)
    const root = getByTestId('root')
    place(getByTestId('band'))
    fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
    for (let i = 0; i < 80; i++) advance(20)
    expect(at(root).x).toBeLessThan(10)
    fireEvent.pointerMove(root, { clientX: 980, clientY: 100 })
    for (let i = 0; i < 80; i++) advance(20)
    expect(at(root).x).toBeGreaterThan(90)
  })

  it('goes back to drifting when the pointer leaves, or is far under the band', () => {
    const { getByTestId } = render(<Band />)
    const root = getByTestId('root')
    place(getByTestId('band'))
    fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
    for (let i = 0; i < 120; i++) advance(20)
    const pinned = at(root).x
    fireEvent.pointerMove(root, { clientX: 20, clientY: 900 })
    for (let i = 0; i < 400; i++) advance(20)
    expect(at(root).x).not.toBeCloseTo(pinned, 0)

    fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
    for (let i = 0; i < 120; i++) advance(20)
    fireEvent.pointerLeave(root)
    for (let i = 0; i < 400; i++) advance(20)
    expect(at(root).x).not.toBeCloseTo(pinned, 0)
  })

  it('does not ask for a frame more often than every 20 ms', () => {
    const { getByTestId } = render(<Band />)
    const root = getByTestId('root')
    advance(20)
    const first = at(root)
    advance(5)
    expect(at(root)).toEqual(first)
    advance(20)
    expect(at(root)).not.toEqual(first)
  })

  it('stands still under reduced motion: at rest, no frames, and the pointer is ignored', () => {
    reducedMotion(true)
    const { getByTestId } = render(<Band />)
    const root = getByTestId('root')
    place(getByTestId('band'))
    expect(root.style.getPropertyValue('--glass-x')).toBe('63.8%')
    expect(frames.size).toBe(0)
    fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
    expect(frames.size).toBe(0)
    expect(at(root).x).toBeCloseTo(63.8, 1)
  })

  it('does nothing at all when it is not enabled', () => {
    const { getByTestId } = render(<Band mode={false} />)
    const root = getByTestId('root')
    place(getByTestId('band'))
    fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
    expect(frames.size).toBe(0)
    expect(root.style.getPropertyValue('--glass-x')).toBe('')
  })

  it('stops asking for frames when the band leaves the screen, and starts again when it returns', () => {
    render(<Band />)
    const [watcher] = watchers
    expect(frames.size).toBe(1)
    act(() =>
      watcher.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as never),
    )
    expect(frames.size).toBe(0)
    act(() =>
      watcher.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as never),
    )
    expect(frames.size).toBe(1)
    // Already running: a second "visible" is not a second loop.
    act(() =>
      watcher.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as never),
    )
    expect(frames.size).toBe(1)
  })

  it('lets go of its frame and its watcher when it unmounts', () => {
    const { unmount } = render(<Band />)
    expect(frames.size).toBe(1)
    unmount()
    expect(frames.size).toBe(0)
    expect(watchers[0].disconnect).toHaveBeenCalled()
  })

  it('works where nothing can watch for the band leaving the screen', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    const { getByTestId } = render(<Band />)
    advance(20)
    expect(getByTestId('root').style.getPropertyValue('--glass-x')).not.toBe('')
  })

  describe('sweeping, for a page that is loading', () => {
    it('crosses the band from off its left edge to off its right in 3.2 s, then starts again', () => {
      const { getByTestId } = render(<Band mode="sweep" />)
      const root = getByTestId('root')
      const seen: number[] = []
      for (let i = 0; i < 170; i++) {
        advance(20)
        seen.push(at(root).x)
      }
      // From left of the band, rising, to right of it, and then round again.
      expect(seen[0]).toBeLessThan(0)
      const top = seen.indexOf(Math.max(...seen))
      expect(Math.max(...seen)).toBeGreaterThan(100)
      for (let i = 1; i <= top; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1])
      expect(top * 20).toBeGreaterThan(3000)
      expect(top * 20).toBeLessThan(3300)
      expect(seen[top + 1]).toBeLessThan(0)
    })

    it('rocks a little up and down as it goes, and the pointer does not steer it', () => {
      const { getByTestId } = render(<Band mode="sweep" />)
      const root = getByTestId('root')
      place(getByTestId('band'))
      for (let i = 0; i < 50; i++) advance(20)
      const before = at(root)
      fireEvent.pointerMove(root, { clientX: 20, clientY: 100 })
      advance(20)
      // Still on its way right, not pulled to the pointer at the left.
      expect(at(root).x).toBeGreaterThan(before.x)
      const ys = new Set<number>()
      for (let i = 0; i < 200; i++) {
        advance(20)
        ys.add(at(root).y)
      }
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(2)
      expect(Math.max(...ys)).toBeLessThanOrEqual(66.2)
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(33.8)
    })

    it('stands still under reduced motion, 60% of the way across, with no frames', () => {
      reducedMotion(true)
      const { getByTestId } = render(<Band mode="sweep" />)
      const root = getByTestId('root')
      expect(root.style.getPropertyValue('--glass-x')).toBe('62.4%')
      expect(root.style.getPropertyValue('--glass-y')).toBe('47.7%')
      expect(frames.size).toBe(0)
    })
  })
})
