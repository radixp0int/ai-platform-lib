const grouped = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat(undefined, {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** A value in the reader's locale: digits grouped, at most two decimals. */
export function formatNumber(value: number): string {
  return grouped.format(value)
}

/** A value short enough for an axis: `950`, `1.2K`, `3M`. */
export function formatCompact(value: number): string {
  return compact.format(value)
}

/** `42 tickets`, or `42%`: a percent sign sits against its number. */
export function withUnit(text: string, unit?: string): string {
  if (!unit) return text
  return unit === '%' ? `${text}%` : `${text} ${unit}`
}

/**
 * Gridlines for an axis that covers `lo` to `hi`: about `count` steps of 1, 2,
 * 2.5 or 5 times a power of ten, from a multiple of the step at or below `lo`
 * to one at or above `hi`. The first and last are the axis's ends.
 */
export function niceTicks(lo: number, hi: number, count = 4): number[] {
  // The extent of no values is ±Infinity: an axis from zero to one.
  if (!Number.isFinite(lo)) lo = 0
  if (!Number.isFinite(hi) || !(hi > lo)) hi = lo + 1
  const raw = (hi - lo) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw * (1 - 1e-9))!
  const digits = Math.max(0, 1 - Math.floor(Math.log10(step)))
  const first = Math.floor(lo / step + 1e-9)
  const last = Math.ceil(hi / step - 1e-9)
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(digits)),
  )
}
