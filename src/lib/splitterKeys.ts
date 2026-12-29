/**
 * Where a key puts a splitter's edge: the arrows move it a step, Home and End
 * take it to its narrowest and widest. `grow` is the arrow that widens the
 * panel, which depends on the side its handle is on. Null for any other key.
 */
export function widthForKey(
  key: string,
  {
    width,
    min,
    max,
    step = 16,
    grow = 'ArrowRight',
  }: {
    width: number
    min: number
    max: number
    step?: number
    grow?: 'ArrowRight' | 'ArrowLeft'
  },
): number | null {
  const shrink = grow === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight'
  const next =
    key === grow
      ? width + step
      : key === shrink
        ? width - step
        : key === 'Home'
          ? min
          : key === 'End'
            ? max
            : null
  return next === null ? null : Math.max(min, Math.min(max, next))
}
