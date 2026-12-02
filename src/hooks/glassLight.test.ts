import { describe, expect, it } from 'vitest'
import {
  REACH,
  REST,
  SWEEP,
  SWEEP_REST,
  aim,
  createLight,
  drift,
  place,
  step,
  sweep,
} from './glassLight'

const band = { left: 100, top: 60, width: 1000, height: 200 }

describe('the pool of light', () => {
  it('starts at rest, a little right of centre and a little high, with nothing steering it', () => {
    expect(createLight()).toEqual({
      x: REST.x,
      y: REST.y,
      tx: REST.x,
      ty: REST.y,
      hover: false,
    })
  })

  it('aims at the pointer, from -1 at the band’s left and top to 1 at its right and bottom', () => {
    const light = createLight()
    aim(light, { x: 100, y: 60 }, band)
    expect([light.tx, light.ty, light.hover]).toEqual([-1, -1, true])
    aim(light, { x: 1100, y: 260 }, band)
    expect([light.tx, light.ty]).toEqual([1, 1])
    aim(light, { x: 600, y: 160 }, band)
    expect([light.tx, light.ty]).toEqual([0, 0])
  })

  it('stops short of the edges when the pointer is outside the band', () => {
    const light = createLight()
    aim(light, { x: -400, y: -50 }, band)
    expect([light.tx, light.ty]).toEqual([-1, -1])
    aim(light, { x: 5000, y: 260 + REACH }, band)
    expect([light.tx, light.ty, light.hover]).toEqual([1, 1, true])
  })

  it('lets go once the pointer is further under the band than it reaches', () => {
    const light = createLight()
    aim(light, { x: 300, y: 100 }, band)
    expect(light.hover).toBe(true)
    aim(light, { x: 300, y: 260 + REACH + 1 }, band)
    expect(light.hover).toBe(false)
  })

  it('drifts on a slow loop that stays inside the band, wider than it is tall', () => {
    for (let ms = 0; ms < 120_000; ms += 700) {
      const { x, y } = drift(ms)
      expect(Math.abs(x)).toBeLessThanOrEqual(0.95)
      expect(Math.abs(y)).toBeLessThanOrEqual(0.5)
    }
    expect(drift(0)).not.toEqual(drift(2000))
  })

  it('glides toward the pointer, not onto it, and steers by the pointer while it is hovering', () => {
    const light = createLight()
    aim(light, { x: 1100, y: 60 }, band)
    step(light, 5000, 20)
    expect(light.tx).toBe(1)
    expect(light.x).toBeGreaterThan(REST.x)
    expect(light.x).toBeLessThan(1)
    const first = light.x
    step(light, 5020, 20)
    expect(light.x).toBeGreaterThan(first)
  })

  it('takes its target from the drift when nothing is steering it', () => {
    const light = createLight()
    step(light, 3000, 20)
    expect({ x: light.tx, y: light.ty }).toEqual(drift(3000))
  })

  it('covers the same ground in the same time at any frame rate', () => {
    const slow = createLight()
    const fast = createLight()
    for (const light of [slow, fast]) aim(light, { x: 1100, y: 160 }, band)
    step(slow, 1000, 40)
    step(fast, 1000, 20)
    step(fast, 1000, 20)
    expect(slow.x).toBeCloseTo(fast.x, 6)
  })

  it('writes the centre as two percentages, 4% to 96% across the band', () => {
    expect(place({ x: -1, y: 1 })).toEqual({ x: '4.0%', y: '96.0%' })
    expect(place({ x: 0, y: 0 })).toEqual({ x: '50.0%', y: '50.0%' })
    expect(place(REST)).toEqual({ x: '63.8%', y: '45.4%' })
  })

  it('can start somewhere else than at rest', () => {
    expect(createLight(SWEEP_REST)).toMatchObject({ x: 0.27, y: -0.05, tx: 0.27, ty: -0.05 })
  })

  it('sweeps across the band every 3.2 s, from off its left edge to off its right', () => {
    expect(sweep(0).x).toBeCloseTo(-1.35, 6)
    expect(sweep(SWEEP / 2).x).toBeCloseTo(0, 6)
    expect(sweep(SWEEP - 1).x).toBeGreaterThan(1.34)
    // Round again: the same place one sweep later.
    expect(sweep(SWEEP + 800).x).toBeCloseTo(sweep(800).x, 6)
    // Off the band at both ends, so the wrap cannot be seen.
    expect(place({ x: sweep(0).x, y: 0 }).x).toBe('-12.1%')
    expect(Number.parseFloat(place({ x: sweep(SWEEP - 1).x, y: 0 }).x)).toBeGreaterThan(111)
  })

  it('rocks the sweeping pool a little up and down, never far from the middle', () => {
    for (let ms = 0; ms < 40_000; ms += 500) expect(Math.abs(sweep(ms).y)).toBeLessThanOrEqual(0.35)
    expect(sweep(0).y).toBeCloseTo(0, 6)
    expect(sweep(4000).y).not.toBeCloseTo(sweep(0).y, 2)
  })
})
