import { describe, expect, it } from 'vitest'
import { formatNumber, minMax, niceTicks, tickFormatter, withUnit } from './numbers'

describe('numbers', () => {
  it('groups digits, with at most two decimals', () => {
    expect(formatNumber(1234.5678)).toMatch(/^1.234.57$/)
  })

  it('writes an axis’s ticks short only when each still reads exactly', () => {
    const read = (ticks: number[]) => ticks.map(tickFormatter(ticks))
    expect(read([0, 500, 1000, 1500])).toEqual(['0', '500', '1K', '1.5K'])
    expect(read([0, 1_250_000, 2_500_000])).toEqual(['0', '1.25M', '2.5M'])
    expect(read([0, 0.002, 0.004])).toEqual(['0', '0.002', '0.004'])
    expect(read([0, 0.25, 0.5])).toEqual(['0', '0.25', '0.5'])
    expect(read([-0.02, 0, 0.02])).toEqual(['-0.02', '0', '0.02'])
    // Years stay years: no `2K`, and no comma.
    expect(read([2019, 2022, 2025])).toEqual(['2019', '2022', '2025'])
    expect(read([2010, 2020, 2030])).toEqual(['2010', '2020', '2030'])
    expect(read([0, 1250, 2500])).toEqual(['0', '1250', '2500'])
  })

  it('finds the ends of a run too long to spread into Math.min', () => {
    expect(minMax(Array.from({ length: 200_000 }, (_, i) => i - 5))).toEqual([-5, 199_994])
  })

  it('answers as Math.min and Math.max do for no values, or one that is not a number', () => {
    expect(minMax([])).toEqual([Infinity, -Infinity])
    expect(minMax([1, Number.NaN, 2])).toEqual([Number.NaN, Number.NaN])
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

  it('draws an axis for values too small for toFixed', () => {
    const ticks = niceTicks(0, 2e-101)
    expect(ticks[0]).toBe(0)
    expect(ticks.at(-1)).toBeCloseTo(2e-101, 110)
  })
})
