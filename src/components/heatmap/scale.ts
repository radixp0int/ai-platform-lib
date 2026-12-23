import { minMax } from '../../lib/numbers'

/** The faintest shade, so the smallest value still shows against the surface. */
export const FLOOR = 0.12

/** The smallest and largest value, or 0 to 1 when there are none. */
export function extent(values: readonly (readonly (number | null)[])[]): [number, number] {
  const numbers = values
    .flat()
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  return numbers.length ? minMax(numbers) : [0, 1]
}

/**
 * How strongly a value is drawn, from the floor at the foot of the domain to
 * solid at its top. Outside the domain it holds at the nearer end. A domain of
 * one value has no range to place it in: zero is faintest, anything else solid.
 */
export function strength(value: number, [lo, hi]: readonly [number, number]): number {
  const flat = value === 0 ? 0 : 1
  const t = hi > lo ? Math.min(1, Math.max(0, (value - lo) / (hi - lo))) : flat
  return FLOOR + (1 - FLOOR) * t
}

/**
 * One hue, thinned toward transparent. Over a light surface more is darker,
 * and over a dark one more is brighter, so the same ramp reads right in both.
 */
export function shade(color: string, amount: number): string {
  return `color-mix(in oklab, ${color} ${Math.round(amount * 100)}%, transparent)`
}
