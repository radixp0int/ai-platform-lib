import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { useOutsidePress } from './useOutsidePress'

/**
 * Which mark is showing its tooltip, and what put it there: a mouse or pen
 * over it, a finger on it, or the keys.
 */
export type ChartCursor<T> = { at: T; by: 'pointer' | 'touch' | 'key' }

/**
 * The box a chart's tooltip is drawn in: as wide as its text, to 18rem, then it
 * wraps. Each chart adds where it sits.
 */
export const chartTooltipClass =
  'pointer-events-none absolute z-10 w-max max-w-72 min-w-36 rounded-control border border-line bg-panel-solid px-2.5 py-1.5 text-xs wrap-anywhere text-ink shadow-lg shadow-(color:--shadow-menu)'

/**
 * A chart's tooltip: which mark it is on, moved there by the pointer or the
 * keys, and how far to slide it so it stays inside the chart.
 *
 * `step` says where a key moves the cursor from `at` (`null` when no tooltip
 * is showing), or returns `null` for a key the chart leaves alone. Esc puts
 * the tooltip away, and so does leaving the plot when the keys opened it.
 *
 * `has` says whether the chart still draws the mark at `at`. When the data
 * changes under a tooltip and its mark is gone, the tooltip is put away.
 *
 * A tap shows a mark's tooltip and leaves it showing when the finger lifts,
 * as a tablet has no hover; tapping another mark moves it, and tapping
 * anywhere outside the chart puts it away.
 *
 * Attach `bounds` to what the tooltip must stay inside, `tip` to the tooltip
 * (drawn inside its mark), `plot` to the focusable plot and `hover(at)` to
 * each mark, then shift the tooltip by `shift` pixels.
 */
export function useChartTooltip<T>(
  step: (key: string, at: T | null) => T | null,
  has: (at: T) => boolean,
) {
  const [held, setCursor] = useState<ChartCursor<T> | null>(null)
  // Cleared as well as hidden, so it doesn't come back when the data does.
  const cursor = held && has(held.at) ? held : null
  if (held && !cursor) setCursor(null)
  const [shift, setShift] = useState(0)
  const bounds = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)

  // A tooltip centred on a mark near either side would run past the chart, and
  // out of its card. Measure it where it would sit, then slide it back in.
  const at = JSON.stringify(cursor?.at ?? null)
  useLayoutEffect(() => {
    const tipEl = tip.current
    const boundsBox = bounds.current?.getBoundingClientRect()
    const markBox = tipEl?.parentElement?.getBoundingClientRect()
    if (!tipEl || !boundsBox || !markBox) return setShift(0)
    // No wider than the chart, or no slide could bring it inside.
    tipEl.style.maxWidth = ''
    if (boundsBox.width > 0 && tipEl.offsetWidth > boundsBox.width)
      tipEl.style.maxWidth = `${boundsBox.width}px`
    const centre = markBox.left + markBox.width / 2
    const half = tipEl.offsetWidth / 2
    const inFromLeft = Math.max(0, boundsBox.left - (centre - half))
    const inFromRight = Math.min(0, boundsBox.right - (centre + half))
    setShift(inFromLeft || inFromRight)
  }, [at])

  useTapAway(bounds, cursor?.by === 'touch', () => setCursor(null))

  // A finger leaves as it lifts: its tooltip stays until a tap elsewhere.
  const leave = (e: PointerEvent) => {
    if (byPointer(e) === 'pointer') setCursor((c) => (c?.by === 'pointer' ? null : c))
  }

  return {
    cursor,
    shift,
    bounds,
    tip,
    /** Puts the tooltip on a mark, for a chart that works out the mark from where the pointer is. */
    point: (mark: T, by: 'pointer' | 'touch') => setCursor({ at: mark, by }),
    /** The pointer left the plot: what it opened closes, and what a finger or the keys did stays. */
    leave,
    hover: (mark: T) => ({
      onPointerEnter: (e: PointerEvent) => setCursor({ at: mark, by: byPointer(e) }),
      onPointerLeave: leave,
    }),
    plot: {
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Escape') {
          if (cursor) {
            e.stopPropagation()
            setCursor(null)
          }
          return
        }
        const next = step(e.key, cursor?.at ?? null)
        if (next == null) return
        e.preventDefault()
        setCursor({ at: next, by: 'key' })
      },
      onBlur: () => setCursor((c) => (c?.by === 'key' ? null : c)),
    },
  }
}

/**
 * A `step` for marks in a row, by index: → and ↓ go on, ← and ↑ go back,
 * Home and End jump to the ends. From no mark, forward keys start at the
 * first and back keys at the last. `vertical: false` leaves ↑ and ↓ alone.
 */
export function stepThrough(count: number, { vertical = true } = {}) {
  return (key: string, at: number | null): number | null => {
    if (count < 1) return null
    const last = count - 1
    if (key === 'ArrowRight' || (vertical && key === 'ArrowDown'))
      return at == null ? 0 : Math.min(last, at + 1)
    if (key === 'ArrowLeft' || (vertical && key === 'ArrowUp'))
      return at == null ? last : Math.max(0, at - 1)
    if (key === 'Home') return 0
    if (key === 'End') return last
    return null
  }
}

/** A finger, or anything that hovers: a mouse or a pen. */
export function byPointer(e: Pick<PointerEvent, 'pointerType'>): 'touch' | 'pointer' {
  return e.pointerType === 'touch' ? 'touch' : 'pointer'
}

/**
 * While `on`, calls `away` when a tap or click lands outside `inside`: how a
 * tooltip a finger opened is put away, having no pointer to leave.
 */
export function useTapAway(
  inside: RefObject<HTMLElement | null>,
  on: boolean,
  away: () => void,
): void {
  useOutsidePress(on, () => [inside.current], away, { capture: true })
}
