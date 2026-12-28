import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { MapTurn } from '../../engine/conversation-map'
import { currentTurn, worthMapping } from './geometry'
import type { MapGeometry } from './types'

const EMPTY: MapGeometry = { tops: [], scrollTop: 0, viewHeight: 0, scrollHeight: 0 }

/** A little air above a turn it jumps to, so its question is not on the edge. */
const JUMP_MARGIN = 12

function same(a: MapGeometry, b: MapGeometry): boolean {
  return (
    a.scrollTop === b.scrollTop &&
    a.viewHeight === b.viewHeight &&
    a.scrollHeight === b.scrollHeight &&
    a.tops.length === b.tops.length &&
    a.tops.every((t, i) => t === b.tops[i])
  )
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * Where a conversation stands in its scroller, and the ways to move it: for the
 * conversation map. It measures the scroller itself rather than being told, so
 * it follows whatever changes the thread: a streamed answer, a window resize, a
 * chart that loads late.
 *
 * Each question is found by the `data-message-id` the thread puts on its
 * messages. `enabled` false stops the measuring, for a chat with no map.
 *
 * A virtualized thread leaves far-off messages out of the page; `thread` says
 * where those are, and jumps to them.
 */
export function useConversationMap(
  containerRef: RefObject<HTMLElement | null>,
  turns: MapTurn[],
  enabled = true,
  thread?: RefObject<{
    offsetOf: (id: number) => number | undefined
    jumpTo: (id: number) => boolean
  } | null>,
) {
  const [geometry, setGeometry] = useState<MapGeometry>(EMPTY)
  const ids = turns.map((t) => t.id).join(',')

  const measure = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const base = el.getBoundingClientRect().top - el.scrollTop
    const tops: number[] = []
    for (const id of ids === '' ? [] : ids.split(',')) {
      const node = el.querySelector(`[data-message-id="${id}"]`)
      tops.push(
        node
          ? node.getBoundingClientRect().top - base
          : (thread?.current?.offsetOf(Number(id)) ?? tops[tops.length - 1] ?? 0),
      )
    }
    const next = {
      tops,
      scrollTop: el.scrollTop,
      viewHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }
    setGeometry((prev) => (same(prev, next) ? prev : next))
  }, [containerRef, ids, thread])

  useEffect(() => {
    const el = containerRef.current
    if (!enabled || !el) return
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    el.addEventListener('scroll', schedule, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(el)
    if (el.firstElementChild) observer?.observe(el.firstElementChild)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', schedule)
      observer?.disconnect()
    }
  }, [containerRef, enabled, measure])

  const scrollTo = useCallback(
    (top: number, instant: boolean) => {
      const el = containerRef.current
      if (!el) return
      const max = Math.max(el.scrollHeight - el.clientHeight, 0)
      el.scrollTo({
        top: Math.min(Math.max(top, 0), max),
        behavior: instant || reducedMotion() ? 'auto' : 'smooth',
      })
    },
    [containerRef],
  )

  // Read in the callbacks without rebuilding them on every scroll.
  const latest = useRef(geometry)
  latest.current = geometry

  const jump = useCallback(
    (index: number) => {
      const id = Number(ids.split(',')[index])
      if (thread?.current?.jumpTo(id)) return
      scrollTo((latest.current.tops[index] ?? 0) - JUMP_MARGIN, false)
    },
    [ids, scrollTo, thread],
  )
  const scrub = useCallback(
    (ratio: number, instant = false) => {
      const g = latest.current
      scrollTo(ratio * g.scrollHeight - g.viewHeight / 2, instant)
    },
    [scrollTo],
  )

  return {
    geometry,
    current: currentTurn(geometry),
    /** Long enough to be worth showing. */
    worth: enabled && worthMapping(geometry, turns.length),
    jump,
    scrub,
  }
}
