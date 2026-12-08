import { useUiSize } from '../../lib/uiSize'
import type { ChartHeight } from './types'

/** A chart narrower than this is drawn compact: 24rem, a small tablet's column or a split view. */
export const COMPACT_WIDTH = 384

/**
 * Each chart's height (a pie's size, a heatmap's cell) when none is given:
 * full, and compact.
 */
export const DEFAULT_SIZE = {
  column: { full: 160, compact: 128 },
  line: { full: 180, compact: 140 },
  scatter: { full: 220, compact: 176 },
  pie: { full: 168, compact: 136 },
  cell: { full: 24, compact: 20 },
} as const

/**
 * Whether a chart draws compact: in a compact UI (the chat widget wraps its
 * tree in `UiSizeProvider value="compact"`), or once `width`, the chart's
 * measured width, is under 24rem. A compact chart is shorter when given no
 * height, and sets its marks and key closer; no text gets smaller than 11px.
 */
export function useCompact(width: number): boolean {
  const ui = useUiSize()
  return ui === 'compact' || (width > 0 && width < COMPACT_WIDTH)
}

/**
 * The height to draw at: the number given, or, filling, the height the plot
 * was measured at, or `fallback` until it has been.
 */
export function drawnHeight(height: ChartHeight, measured: number, fallback: number): number {
  if (height !== 'fill') return height
  return measured > 0 ? measured : fallback
}
