const grouped = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
const short = (options: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(undefined, { notation: 'compact', ...options })
const compact = short({ maximumFractionDigits: 1 })
const compactFine = short({ maximumFractionDigits: 2 })
const compactExact = short({ maximumSignificantDigits: 12 })
// Twelve digits write any tick exactly, without its float noise. `min2` leaves
// four digits together, so a year reads 2019.
const full = new Intl.NumberFormat(undefined, {
  maximumSignificantDigits: 12,
  useGrouping: 'min2',
})

/** A value in the reader's locale: digits grouped, at most two decimals. */
export function formatNumber(value: number): string {
  return grouped.format(value)
}

/** A large number cut short, to one decimal: `37.1T`. For where the whole one can't fit. */
export function formatShort(value: number): string {
  return compact.format(value)
}

/**
 * How to write one axis's ticks: short (`950`, `1.5K`, `3M`) when each still
 * reads as exactly itself, and in full when any would be rounded, as 0.002
 * would to `0` and the year 2019 to `2K`. A whole axis is written one way.
 */
export function tickFormatter(ticks: readonly number[]): (value: number) => string {
  // A second decimal only from 10,000 up: below that, `2.01K` reads worse than `2010`.
  const tried = ticks.some((t) => Math.abs(t) >= 10_000) ? [compact, compactFine] : [compact]
  const format =
    tried.find((f) => ticks.every((t) => f.format(t) === compactExact.format(t))) ?? full
  return (value) => format.format(value)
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
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const tick = (first + i) * step
    // Rounding clears float noise, but `toFixed` takes 100 digits at most.
    return digits > 100 ? tick : Number(tick.toFixed(digits))
  })
}

/**
 * The smallest and largest of `values`, as `Math.min` and `Math.max` give them:
 * Infinity and -Infinity when there are none, NaN when one is NaN. For data,
 * which can be too long to spread into either without overflowing the stack.
 */
export function minMax(values: readonly number[]): [number, number] {
  let min = Infinity
  let max = -Infinity
  for (const v of values) {
    min = Math.min(min, v)
    max = Math.max(max, v)
  }
  return [min, max]
}
