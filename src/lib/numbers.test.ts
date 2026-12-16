import { describe, expect, it } from 'vitest'
import { formatCompact, formatNumber, niceTicks, withUnit } from './numbers'

describe('numbers', () => {
  it('groups digits, with at most two decimals', () => {
    expect(formatNumber(1234.5678)).toMatch(/^1.234.57$/)
  })

  it('shortens a value for an axis', () => {
    expect(formatCompact(950)).toBe('950')
    expect(formatCompact(1250)).toMatch(/^1.3K$/)
    expect(formatCompact(3_000_000)).toBe('3M')
  })

  it('writes a unit after a space, except a percent sign', () => {
    expect(withUnit('42', 'tickets')).toBe('42 tickets')
    expect(withUnit('42', '%')).toBe('42%')
    expect(withUnit('42')).toBe('42')
  })

  it.each([
    [0, 146, [0, 50, 100, 150]],
    [0, 5.2, [0, 2, 4, 6]],
    [0, 0.8, [0, 0.2, 0.4, 0.6, 0.8]],
    [-3, 10, [-5, 0, 5, 10]],
    [0, 12_500, [0, 5000, 10_000, 15_000]],
    [70, 100, [70, 80, 90, 100]],
  ])('puts tidy gridlines over %d to %d', (lo, hi, ticks) => {
    expect(niceTicks(lo, hi)).toEqual(ticks)
  })

  it('still draws an axis when every value is the same', () => {
    expect(niceTicks(0, 0)).toEqual([0, 0.25, 0.5, 0.75, 1])
  })

  it('makes an axis from zero to one for the extent of no values', () => {
    expect(niceTicks(Math.min(), Math.max())).toEqual([0, 0.25, 0.5, 0.75, 1])
    expect(niceTicks(0, Math.max())).toEqual([0, 0.25, 0.5, 0.75, 1])
  })
})
