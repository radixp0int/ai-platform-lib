import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useAttached } from './use-attached'

/** A box's size in pixels; 0 until it is measured. */
export type BoxSize = { width: number; height: number }

/**
 * The size of the element `ref` is given to, kept up to date while `on`, or
 * of the element an existing ref, `given`, is on. Measured before the browser
 * paints, so a chart drawn from it doesn't jump. 0 by 0 until measured, and
 * where nothing can measure (a test's jsdom).
 */
export function useBox<T extends HTMLElement>(
  on = true,
  given?: RefObject<T | null>,
): [RefObject<T | null>, BoxSize] {
  const own = useRef<T>(null)
  const ref = given ?? own
  const [size, setSize] = useState<BoxSize>({ width: 0, height: 0 })
  const el = useAttached(ref)
  useLayoutEffect(() => {
    if (!on || !el) return
    const measure = () => {
      const { width, height } = el.getBoundingClientRect()
      setSize((was) => (was.width === width && was.height === height ? was : { width, height }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [on, el])
  return [ref, size]
}
