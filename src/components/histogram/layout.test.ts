import { describe, expect, it } from 'vitest'
import { axisLabels, columnsPath, markNames } from './layout'

describe('histogram layout', () => {
  it('draws columns apart with room, and as one outline without', () => {
    expect(columnsPath([10, 20], 100, 50).match(/M/g)).toHaveLength(2)
    expect(columnsPath(Array(200).fill(10), 100, 50).match(/M/g)).toHaveLength(1)
  })

  it('keeps a lone tall bin when there are more bins than pixels', () => {
    const heights = Array<number>(20_000).fill(0)
    heights[12_345] = 40
    const path = columnsPath(heights, 300, 50)
    expect(path.match(/H/g)).toHaveLength(300)
    expect(path).toContain('V10H')
  })

  it('thins the labels along the foot until none touch, keeping the open end', () => {
    const at = (v: number) => v * 40
    const spots = axisLabels([0, 1, 2, 3, 4, 5], 7, at, () => 60, 300)
    for (let i = 1; i < spots.length; i++)
      expect(spots[i - 1].left + spots[i - 1].width + 8).toBeLessThanOrEqual(spots[i].left)
    expect(spots.at(-1)!.value).toBe(7)
    expect(spots.every((s) => s.left >= 0 && s.left + s.width <= 300)).toBe(true)
  })

  it('writes one label where only one fits', () => {
    expect(
      axisLabels(
        [0, 1],
        null,
        (v) => v * 50,
        () => 500,
        100,
      ),
    ).toEqual([{ value: 0, left: 0, width: 100 }])
  })

  it('keeps a mark’s name inside the plot and clear of the rules above', () => {
    // The second name would cross the first rule on its left, so it goes right.
    expect(markNames([100, 120], [50, 60], 300)).toEqual([106, 126])
    // At the far end it turns back.
    expect(markNames([290], [50], 300)).toEqual([234])
    // Neither side holds it.
    expect(markNames([100], [200], 250)).toBeNull()
  })
})
