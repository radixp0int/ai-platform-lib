/** The stretches of indices, in order, where `has` holds: what a gap leaves of a run. */
export function runs(count: number, has: (i: number) => boolean): number[][] {
  const found: number[][] = []
  for (let i = 0; i < count; i++) {
    if (!has(i)) continue
    if (i > 0 && has(i - 1)) found.at(-1)!.push(i)
    else found.push([i])
  }
  return found
}

/**
 * A line through `values`, each placed by `point`, broken at a missing value.
 * One left on its own between gaps is drawn as a dot, under a round linecap.
 */
export function brokenPath(
  values: readonly number[],
  point: (k: number, value: number) => string,
): string {
  return runs(values.length, (k) => Number.isFinite(values[k]))
    .map((run) => {
      const points = run.map((k) => point(k, values[k])).join(' L')
      return `M${points}${run.length === 1 && values.length > 1 ? ' h0' : ''}`
    })
    .join(' ')
}
