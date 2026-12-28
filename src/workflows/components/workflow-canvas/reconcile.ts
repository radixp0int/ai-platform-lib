// Carrying a rebuild over to what React Flow already holds. The canvas rebuilds
// its nodes and edges on every update to a run, but most of them come out as
// they were: keeping those objects means they are not drawn or measured again,
// and a node the reader has dragged stays where they put it.

/** Structural equality over the plain objects and arrays a build is made of. */
export function sameBuild(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        key in b &&
        sameBuild((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    )
  )
}

type Item = { id: string; selected?: boolean; position?: { x: number; y: number } }

/**
 * What to hand React Flow: `held` is what it has now, `before` what was built
 * last time and `built` what has been built this time. An item that was built
 * the same keeps the held object. A changed one takes the new values over the
 * held ones, but keeps where it was dragged unless the build itself moved it.
 */
export function reconcile<T extends Item>(held: T[], built: T[], before: readonly T[]): T[] {
  const heldById = new Map(held.map((item) => [item.id, item]))
  const beforeById = new Map(before.map((item) => [item.id, item]))
  return built.map((item) => {
    const current = heldById.get(item.id)
    const previous = beforeById.get(item.id)
    if (!current || !previous) return item
    if (sameBuild(previous, item) && !current.selected === !item.selected) return current
    return {
      ...current,
      ...item,
      selected: item.selected ?? false,
      ...(item.position &&
        sameBuild(previous.position, item.position) && { position: current.position }),
    }
  })
}
