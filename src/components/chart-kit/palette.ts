/**
 * The categorical series colours, in order: give each series the next one,
 * never cycle them, and fold whatever is past the last into "Other". Each is
 * stepped for light and for dark by the brand (`--series-1` to `--series-10`).
 *
 * Written out in full rather than built from a number: Tailwind only emits
 * the theme variables it finds spelled out in the source.
 */
export const SERIES_COLORS = [
  'var(--color-series-1)',
  'var(--color-series-2)',
  'var(--color-series-3)',
  'var(--color-series-4)',
  'var(--color-series-5)',
  'var(--color-series-6)',
  'var(--color-series-7)',
  'var(--color-series-8)',
  'var(--color-series-9)',
  'var(--color-series-10)',
] as const

/** What is left over — "Other", "Everything else" — in grey: not one more thing. */
export const OTHER_COLOR = 'var(--color-series-other)'

/**
 * What gaps and rings between touching marks are painted in: the surface the
 * chart sits on. The panel, unless a frame sets `--chart-surface` to its own.
 */
export const CHART_SURFACE = 'var(--color-chart-surface)'

/** The `k`th series colour, from zero; past the last, the grey of "Other". */
export function seriesColor(k: number): string {
  return SERIES_COLORS[k] ?? OTHER_COLOR
}

/** The stroke-dasharray for each of a line's dashes, `undefined` for solid. */
export const DASH = { solid: undefined, dashed: '7 4', dotted: '1.5 4' } as const
