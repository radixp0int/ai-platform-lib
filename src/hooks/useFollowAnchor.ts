import { useEffect, useRef } from 'react'

/**
 * Keeps a floating surface beside its anchor while it is open: calls `place`
 * whenever the anchor or the window has moved or changed size.
 *
 * Measured once per animation frame, not on events. The anchor moves for
 * reasons that emit nothing, such as a streaming message above it growing a
 * line, and `scroll` neither bubbles nor crosses shadow boundaries. A shared
 * overlay can also live outside the scroller that moved.
 */
export function useFollowAnchor(
  anchor: Element | null,
  active: boolean,
  place: () => void,
  /**
   * Anything else the position depends on, such as the surface's own size.
   * Return null while the surface isn't there to place.
   */
  extra: () => string | null = () => '',
) {
  const latest = useRef({ place, extra })
  latest.current = { place, extra }

  useEffect(() => {
    if (!active || !anchor) return
    let frame = 0
    let last = ''
    const tick = () => {
      const more = latest.current.extra()
      if (more !== null) {
        const r = anchor.getBoundingClientRect()
        const key = `${r.top}|${r.left}|${r.width}|${window.innerWidth}|${window.innerHeight}|${more}`
        if (key !== last) {
          last = key
          latest.current.place()
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [anchor, active])
}
