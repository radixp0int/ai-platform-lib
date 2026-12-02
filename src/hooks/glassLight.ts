// The pool of light under a glass band: where it is, where it is going, and how
// it gets there. Plain numbers in, plain numbers out, so the hook that drives it
// (`useGlassLight`) is only timing and the DOM.
//
// The pool's centre is held as two numbers from -1 to 1 across the band: -1 is
// the left edge and the top, 1 the right edge and the bottom.

export type Light = {
  /** Where the pool is now. */
  x: number
  y: number
  /** Where it is heading. */
  tx: number
  ty: number
  /** The pointer is steering it. Without the pointer it drifts on its own. */
  hover: boolean
}

/** Where the pool rests with no pointer and nothing moving: a little right of centre, a little high. */
export const REST = { x: 0.3, y: -0.1 } as const

/** How far under the band the pointer still steers the pool, in px. Past it the pool drifts. */
export const REACH = 92

/**
 * How much of the way to its target the pool covers in one 20 ms frame. A
 * rate per frame, so the glide looks the same at any frame rate.
 */
const GLIDE = 0.08
const FRAME = 20

/** How far from the band's centre the pool reaches, as a share of the band: 4% to 96%. */
const SWING = 46

const clamp = (v: number) => Math.max(-1, Math.min(1, v))

export function createLight(at: { x: number; y: number } = REST): Light {
  return { x: at.x, y: at.y, tx: at.x, ty: at.y, hover: false }
}

/** How long the pool takes to cross the band while a section loads, in ms. */
export const SWEEP = 3200

/** Where the sweep stands still under reduced motion: where it would be 60% of the way across. */
export const SWEEP_REST = { x: 0.27, y: -0.05 } as const

/**
 * Where the pool is `ms` into the sweep: it crosses the band left to right
 * every `SWEEP` ms, starting and ending off its edges so that the wrap is not
 * seen, and rocks gently up and down as it goes.
 */
export function sweep(ms: number): { x: number; y: number } {
  return { x: -1.35 + 2.7 * ((ms % SWEEP) / SWEEP), y: Math.sin(ms / 2600) * 0.35 }
}

/**
 * Steers the pool toward a pointer. `band` is the band's box on the screen. A
 * pointer more than `REACH` under it, or too far to count, lets the pool go.
 */
export function aim(
  light: Light,
  pointer: { x: number; y: number },
  band: { left: number; top: number; width: number; height: number },
): void {
  const down = pointer.y - band.top
  if (down > band.height + REACH) {
    light.hover = false
    return
  }
  light.hover = true
  light.tx = clamp(((pointer.x - band.left) / band.width) * 2 - 1)
  light.ty = clamp((down / band.height) * 2 - 1)
}

/** Where an idle pool wanders to at `ms`: a slow, lopsided loop, wider than it is tall. */
export function drift(ms: number): { x: number; y: number } {
  return { x: Math.sin(ms / 4600) * 0.95, y: Math.sin(ms / 6800 + 1) * 0.5 }
}

/** One frame, `elapsed` ms after the last: pick the target, then glide toward it. */
export function step(light: Light, ms: number, elapsed: number): void {
  if (!light.hover) {
    const to = drift(ms)
    light.tx = to.x
    light.ty = to.y
  }
  const share = 1 - Math.pow(1 - GLIDE, elapsed / FRAME)
  light.x += (light.tx - light.x) * share
  light.y += (light.ty - light.y) * share
}

/** The pool's centre as the CSS the dots' mask reads: two percentages. */
export function place(light: Pick<Light, 'x' | 'y'>): { x: string; y: string } {
  return {
    x: `${(50 + light.x * SWING).toFixed(1)}%`,
    y: `${(50 + light.y * SWING).toFixed(1)}%`,
  }
}
