import type { MapGeometry } from './types'

/**
 * A chat is long enough for a map once it runs past this many screens. Before
 * that, scrolling is quicker than aiming at a drawing.
 */
export const MAP_MIN_SCREENS = 2

/** The reader's place: the turn at about a third of the way down the screen,
 *  or the last one once they have reached the bottom. */
export function currentTurn(g: MapGeometry): number {
  const last = g.tops.length - 1
  if (last < 0) return 0
  if (g.scrollTop + g.viewHeight >= g.scrollHeight - 4) return last
  const probe = g.scrollTop + g.viewHeight * 0.35
  let found = 0
  for (let i = 0; i <= last; i++) if (g.tops[i]! <= probe) found = i
  return found
}

/** Where a turn starts and how far it runs, as shares (0 to 100) of the thread. */
export function turnSpan(g: MapGeometry, index: number): { start: number; size: number } {
  const total = g.scrollHeight || 1
  const top = g.tops[index] ?? 0
  const end = g.tops[index + 1] ?? total
  return { start: (top / total) * 100, size: (Math.max(end - top, 0) / total) * 100 }
}

/** What the screen shows now, as shares (0 to 100) of the thread. */
export function viewSpan(g: MapGeometry): { start: number; size: number } {
  const total = g.scrollHeight || 1
  return { start: (g.scrollTop / total) * 100, size: (g.viewHeight / total) * 100 }
}

/** Whether any of a turn is on screen. */
export function turnInView(g: MapGeometry, index: number): boolean {
  const top = g.tops[index] ?? 0
  const end = g.tops[index + 1] ?? g.scrollHeight
  return top < g.scrollTop + g.viewHeight && end > g.scrollTop
}

/** The turn at a share (0 to 1) of the thread's height. */
export function turnAt(g: MapGeometry, ratio: number): number {
  const at = ratio * g.scrollHeight
  let found = 0
  for (let i = 0; i < g.tops.length; i++) if (g.tops[i]! <= at) found = i
  return found
}

/** Whether the thread is long enough, and has enough turns, to be worth a map. */
export function worthMapping(g: MapGeometry, turns: number): boolean {
  return turns >= 2 && g.viewHeight > 0 && g.scrollHeight > g.viewHeight * MAP_MIN_SCREENS
}
