import { useCallback, useEffect, useRef, type PointerEvent } from 'react'
import { SWEEP_REST, aim, createLight, place, step, sweep } from './glassLight'
import { useMediaQuery } from './useMediaQuery'

/** A frame at most every 20 ms: the pool glides, it does not need 120 repaints a second. */
const FRAME = 20

export type GlassLightMode = 'follow' | 'sweep'

/**
 * Drives the pool of light on a glass band (`GlassDots` with `reveal="pool"`).
 * With `follow` it follows the pointer while the pointer is on the band or just
 * under it, and drifts on its own otherwise. With `sweep`, for a page that is
 * loading, it crosses the band left to right every 3.2 s and ignores the
 * pointer. `false` does nothing. It writes the pool's centre as `--glass-x`
 * and `--glass-y` on the root, so the dots in the band and any small glass
 * inside the root read it.
 *
 *     const { rootRef, bandRef, onPointerMove, onPointerLeave } = useGlassLight('follow')
 *     <div ref={rootRef} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
 *       <header ref={bandRef}>…<GlassDots reveal="pool" /></header>
 *       …the page, which the pointer also steers…
 *     </div>
 *
 * With `prefers-reduced-motion` it does nothing but leave the pool at rest: no
 * drift, no following, no frames. It also stops asking for frames while the
 * band is off the screen.
 */
export function useGlassLight<
  Root extends HTMLElement = HTMLElement,
  Band extends HTMLElement = HTMLElement,
>(mode: GlassLightMode | false = 'follow') {
  const rootRef = useRef<Root>(null)
  const bandRef = useRef<Band>(null)
  const light = useRef(createLight())
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')
  const live = mode !== false && !calm

  useEffect(() => {
    const root = rootRef.current
    if (!mode || !root) return
    const sweeping = mode === 'sweep'
    const write = () => {
      const at = place(light.current)
      root.style.setProperty('--glass-x', at.x)
      root.style.setProperty('--glass-y', at.y)
    }
    if (calm) {
      light.current = createLight(sweeping ? SWEEP_REST : undefined)
      write()
      return
    }

    let frame = 0
    // The sweep starts at the left edge when the band mounts.
    const began = performance.now()
    let last = began
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const elapsed = now - last
      if (elapsed < FRAME) return
      last = now
      if (sweeping) Object.assign(light.current, sweep(now - began))
      else step(light.current, now, elapsed)
      write()
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }
    write()
    start()
    // Off the screen, nothing needs the next frame.
    const band = bandRef.current
    const watcher =
      band && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
        : undefined
    if (band) watcher?.observe(band)
    return () => {
      stop()
      watcher?.disconnect()
    }
  }, [mode, calm])

  const onPointerMove = useCallback(
    (event: PointerEvent) => {
      const band = bandRef.current
      // A sweep has its own way across; the pointer does not steer it.
      if (!live || mode !== 'follow' || !band) return
      aim(light.current, { x: event.clientX, y: event.clientY }, band.getBoundingClientRect())
    },
    [live, mode],
  )
  const onPointerLeave = useCallback(() => {
    light.current.hover = false
  }, [])

  return { rootRef, bandRef, onPointerMove, onPointerLeave }
}
