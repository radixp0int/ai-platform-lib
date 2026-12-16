import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Heatmap } from './heatmap'

const HOURS = Array.from({ length: 12 }, (_, h) => `${String(h * 2).padStart(2, '0')}:00`)
const foot = () =>
  [...document.querySelectorAll('[role="group"] > span')]
    .map((s) => s.textContent)
    .filter(Boolean)
    .slice(1)

afterEach(() => vi.restoreAllMocks())

/** Lay the grid out: cells `cell` pixels wide, the widest label `label` pixels. */
function layOut(cell: number, label: number) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const width = this.hasAttribute('data-column')
      ? cell
      : this.classList.contains('invisible')
        ? label
        : 0
    return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON() {} }
  })
}

const draw = () =>
  render(<Heatmap label="Tickets" rows={['Mon']} columns={HOURS} values={[HOURS.map(() => 1)]} />)

describe('Heatmap column labels', () => {
  it('labels every column when each label fits its column', () => {
    layOut(48, 30)
    draw()
    expect(foot()).toEqual(HOURS)
  })

  it('thins the labels in a narrow chart, so none run together', () => {
    // 30 + 8 of room needs three 18-pixel columns.
    layOut(16, 30)
    draw()
    expect(foot()).toEqual(['00:00', '06:00', '12:00', '22:00'])
  })

  it('thins them further when the last, wider than its column, would run into the one before', () => {
    // 40 + 8 of room needs a 14-pixel column pitch four times over, and the last label, set
    // back from its column's edge by 14px, stands that much nearer: five columns apart.
    layOut(12, 40)
    draw()
    expect(foot()).toEqual(['00:00', '10:00', '22:00'])
  })

  it('measures again when the chart is resized', () => {
    // Every observer the chart makes, so a resize reaches each of them.
    const observers: (() => void)[] = []
    const resize = () => observers.forEach((callback) => callback())
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          observers.push(callback)
        }
        observe() {}
        disconnect() {}
      },
    )
    layOut(48, 30)
    draw()
    expect(foot()).toHaveLength(12)
    layOut(16, 30)
    act(() => resize())
    expect(foot()).toHaveLength(4)
    vi.unstubAllGlobals()
  })
})
