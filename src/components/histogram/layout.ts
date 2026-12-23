// Where the histogram's columns, axis labels and mark names go, in pixels.

/** A slot narrower than this has no room for a gap: the columns are drawn as one outline. */
const TOUCHING = 4

/** Room to leave between two labels, and between a mark's rule and its name. */
const LABEL_GAP = 8
const RULE_GAP = 6

const fixed = (v: number) => Number(v.toFixed(2))

/** With more bins than pixels, the tallest of the bins under each pixel, so a lone one still shows. */
function perPixel(heights: readonly number[], width: number): readonly number[] {
  const columns = Math.floor(width)
  if (columns < 1 || heights.length <= columns) return heights
  return Array.from({ length: columns }, (_, c) => {
    const to = Math.floor(((c + 1) * heights.length) / columns)
    let tallest = 0
    for (let j = Math.floor((c * heights.length) / columns); j < to; j++)
      tallest = Math.max(tallest, heights[j])
    return tallest
  })
}

/**
 * Every column as one path, so twenty thousand bins cost one element. With room
 * for it, each stands apart with rounded shoulders; without, they are drawn as
 * one outline, a step a bin, or a step a pixel once bins are narrower than that.
 */
export function columnsPath(heights: readonly number[], width: number, height: number): string {
  const slot = width / heights.length
  if (slot < TOUCHING) {
    const drawn = perPixel(heights, width)
    const step = width / drawn.length
    const steps = drawn.map(
      (tall, j) => `V${fixed(height - tall)}H${Number(((j + 1) * step).toFixed(4))}`,
    )
    return `M0,${height}${steps.join('')}V${height}Z`
  }
  return heights.map((tall, j) => columnPath(j * slot + 1, slot - 2, tall, height)).join('')
}

/** One column, `tall` high from the foot, or nothing for an empty bin. */
export function columnPath(left: number, width: number, tall: number, height: number): string {
  if (!(tall > 0) || !(width > 0)) return ''
  const r = Math.min(3, width / 2, tall)
  const [x, y, right] = [fixed(left), fixed(height - tall), fixed(left + width)]
  return `M${x},${height}V${fixed(y + r)}Q${x},${y} ${fixed(x + r)},${y}H${fixed(right - r)}Q${right},${y} ${right},${fixed(y + r)}V${height}Z`
}

export type Spot = { value: number; left: number; width: number }

/**
 * Which labels along the foot are written, and where: each centred on its value
 * but kept inside the plot, and, when they would run together, every second,
 * third and so on. `last`, an open end's label, is kept before the others.
 */
export function axisLabels(
  values: readonly number[],
  last: number | null,
  at: (value: number) => number,
  widthOf: (value: number) => number,
  plot: number,
): Spot[] {
  const spot = (value: number): Spot => {
    const width = Math.min(plot, widthOf(value))
    const left = Math.max(0, Math.min(plot - width, at(value) - width / 2))
    return { value, left, width }
  }
  const apart = (spots: Spot[]) =>
    spots.every((s, i) => !i || spots[i - 1].left + spots[i - 1].width + LABEL_GAP <= s.left)
  for (let every = 1; every <= values.length; every++) {
    const some = values.filter((_, i) => i % every === 0).map(spot)
    const spots = last == null ? some : [...some, spot(last)]
    if (apart(spots)) return spots
  }
  const only = last ?? values[0]
  return only == null ? [] : [spot(only)]
}

/**
 * Where each mark's name starts, one row each, the first highest: to the right
 * of its rule, or to the left when that would leave the plot or cross a rule
 * from a row above. `null` when a name fits neither way.
 */
export function markNames(
  rules: readonly number[],
  widths: readonly number[],
  plot: number,
): number[] | null {
  const lefts: number[] = []
  for (const [i, x] of rules.entries()) {
    const width = widths[i]
    const left = [x + RULE_GAP, x - RULE_GAP - width].find(
      (from) =>
        from >= 0 &&
        from + width <= plot &&
        rules.slice(0, i).every((rule) => rule < from - 2 || rule > from + width + 2),
    )
    if (left == null) return null
    lefts.push(left)
  }
  return lefts
}
