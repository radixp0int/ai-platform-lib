import { describe, expect, it } from 'vitest'
import { currentTurn, turnAt, turnInView, turnSpan, viewSpan, worthMapping } from './geometry'
import type { MapGeometry } from './types'

const g = (scrollTop: number, over: Partial<MapGeometry> = {}): MapGeometry => ({
  tops: [0, 1000, 2000, 3000],
  scrollTop,
  viewHeight: 800,
  scrollHeight: 4000,
  ...over,
})

describe('currentTurn', () => {
  it('is the turn a third of the way down the screen', () => {
    expect(currentTurn(g(0))).toBe(0)
    expect(currentTurn(g(800))).toBe(1)
    expect(currentTurn(g(1800))).toBe(2)
  })

  it('is the last once the bottom is reached, however short it runs', () => {
    expect(currentTurn(g(3200))).toBe(3)
    expect(currentTurn(g(3200, { tops: [0, 1000, 2000, 3900] }))).toBe(3)
  })

  it('is the first when nothing is measured', () => {
    expect(currentTurn(g(0, { tops: [] }))).toBe(0)
  })
})

describe('spans', () => {
  it('give a turn its share of the thread, the last running to the end', () => {
    expect(turnSpan(g(0), 1)).toEqual({ start: 25, size: 25 })
    expect(turnSpan(g(0), 3)).toEqual({ start: 75, size: 25 })
  })

  it('give the screen its share', () => {
    expect(viewSpan(g(1000))).toEqual({ start: 25, size: 20 })
  })

  it('say which turns are on screen', () => {
    expect(turnInView(g(900), 0)).toBe(true)
    expect(turnInView(g(900), 1)).toBe(true)
    expect(turnInView(g(900), 2)).toBe(false)
  })

  it('find the turn at a point of the thread', () => {
    expect(turnAt(g(0), 0.1)).toBe(0)
    expect(turnAt(g(0), 0.6)).toBe(2)
    expect(turnAt(g(0), 1)).toBe(3)
  })
})

describe('worthMapping', () => {
  it('wants two turns and more than two screens', () => {
    expect(worthMapping(g(0), 4)).toBe(true)
    expect(worthMapping(g(0), 1)).toBe(false)
    expect(worthMapping(g(0, { scrollHeight: 1600 }), 4)).toBe(false)
    expect(worthMapping(g(0, { viewHeight: 0 }), 4)).toBe(false)
  })
})

describe('with nothing measured', () => {
  it('measures against one pixel, and finds the first turn', () => {
    const none = g(0, { tops: [], scrollHeight: 0, viewHeight: 0 })
    expect(turnSpan(none, 0)).toEqual({ start: 0, size: 100 })
    expect(viewSpan(none)).toEqual({ start: 0, size: 0 })
    expect(turnAt(none, 0.5)).toBe(0)
    expect(turnInView(none, 0)).toBe(false)
  })
})
