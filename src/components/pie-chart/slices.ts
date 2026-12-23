import { OTHER_COLOR, SERIES_COLORS } from '../chart-kit'
import type { PieSlice } from './types'

/**
 * The most slices a pie draws. Past it the smallest fold into one: six series
 * colours stay apart side by side, and more slices than that are too thin to
 * compare anyway.
 */
export const MAX_SLICES = 6

const COLORS = SERIES_COLORS.slice(0, MAX_SLICES)

/** A slice as drawn: its colour, and what it holds when it is the folded "Other". */
export type DrawnSlice = PieSlice & { color: string; folded?: readonly PieSlice[] }

/**
 * The slices to draw: the positive ones, largest first, each in the next
 * series colour. Past `MAX_SLICES` the smallest fold into one slice named
 * `other`, in grey, last; a slice already named that folds in with them.
 */
export function pieSlices(slices: readonly PieSlice[], other: string): DrawnSlice[] {
  const sorted = slices.filter((s) => s.value > 0).sort((a, b) => b.value - a.value)
  const kept =
    sorted.length > MAX_SLICES
      ? sorted.filter((s) => s.name !== other).slice(0, MAX_SLICES - 1)
      : sorted
  const rest = sorted.filter((s) => !kept.includes(s))
  const drawn: DrawnSlice[] = kept.map((s, k) => ({ ...s, color: COLORS[k] }))
  if (rest.length) {
    const value = rest.reduce((sum, s) => sum + s.value, 0)
    drawn.push({ name: other, value, color: OTHER_COLOR, folded: rest })
  }
  return drawn
}
