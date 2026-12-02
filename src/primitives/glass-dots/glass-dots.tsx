import { useEffect, useRef, type CSSProperties } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import type { GlassDotsProps, GlassDotsReveal, GlassDotsScale } from './types'

// The glass on a navy surface: a lattice of tall lozenges (tiles 1 : 2) of which
// only the corners show, as tiny dots. Three layers of dots, each pulsing on its
// own beat, and a mask so that they show in one place only. The gradient the
// dots sit on belongs to the surface, not to this.

const WHITE = 'rgb(255 255 255 / 0.4)'
const WARM = 'rgb(255 244 220 / 0.5)'

/** Tile width and height, in px. */
const TILE: Record<GlassDotsScale, { w: number; h: number }> = {
  band: { w: 30, h: 60 },
  small: { w: 15, h: 30 },
}

/**
 * The layers: the lattice, the lattice shifted by half a tile, and a sparse warm
 * one (a tile three wide and two tall, so one dot to six of the others).
 */
const LAYERS = [
  { name: 'a', colour: WHITE, radius: '0.8px, transparent 1.7px', across: 1, down: 1 },
  { name: 'b', colour: WHITE, radius: '0.8px, transparent 1.7px', across: 1, down: 1 },
  { name: 'c', colour: WARM, radius: '0.9px, transparent 2px', across: 3, down: 2 },
] as const

function layerStyle(index: number, scale: GlassDotsScale): CSSProperties {
  const { w, h } = TILE[scale]
  const layer = LAYERS[index]
  const origin = [`${0}px ${0}px`, `${w / 2}px ${h / 2}px`, `${w * 1.5}px ${h}px`][index]
  return {
    backgroundImage: `radial-gradient(circle at 50% 50%, ${layer.colour} 0 ${layer.radius})`,
    backgroundSize: `${w * layer.across}px ${h * layer.down}px`,
    backgroundPosition: origin,
    // At rest, and under reduced motion, a layer sits half way through its beat.
    opacity: 0.5,
  }
}

/**
 * How long one beat of each layer lasts, in ms. These are 2π times 1280, 1820
 * and 2540 for the pool, and 800, 1138 and 1588 for the corner: the periods of
 * the sines the design drew them with.
 */
const BEAT: Record<GlassDotsReveal, readonly number[]> = {
  pool: [8042, 11435, 15959],
  corner: [5027, 7150, 9978],
}
/** Where in its beat each layer starts, in radians, so the three are never in step. */
const OFFSET = [0, 2.1, 4.3]

const SINE = 'cubic-bezier(0.37, 0, 0.63, 1)'
/** Dim, bright, dim, eased as a sine: the layer's opacity runs from 0 to 1 and back. */
const PULSE: Keyframe[] = [
  { opacity: 0, easing: SINE },
  { opacity: 1, easing: SINE },
  { opacity: 0 },
]

const MASK: Record<GlassDotsReveal, string> = {
  pool: 'radial-gradient(ellipse 24% 120% at var(--glass-x, 64%) var(--glass-y, 45%), #000 0%, rgb(0 0 0 / 0.5) 40%, transparent 100%)',
  corner:
    'radial-gradient(ellipse 88% 200% at 100% 100%, #000 0%, rgb(0 0 0 / 0.6) 22%, rgb(0 0 0 / 0.26) 52%, rgb(0 0 0 / 0.07) 80%, transparent 100%)',
}

/**
 * The dots of the glass treatment: three layers of tiny lit points on a lattice
 * of tall lozenges, shown only where a mask lets the light in. Quiet on purpose.
 * Draw it as the first child of a surface that is `relative isolate`; it fills
 * the surface, sits behind what else is in it, and takes the surface's corners.
 * It is decoration: hidden from assistive tech and out of the pointer's way.
 *
 * The surface brings the gradient. A navy band is
 * `linear-gradient(112deg, #002a52, #002d57 46%, #03336a)`, and a small blue
 * rectangle (a primary button, a selected tab) is a gradient on `brand-600`
 * with `scale="small"`.
 *
 * It pulses on the compositor, and stands still under `prefers-reduced-motion`.
 */
export function GlassDots({
  scale = 'band',
  reveal = 'corner',
  pace = 'calm',
  className = '',
}: GlassDotsProps) {
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')
  const layers = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    if (calm) return
    const running = layers.current.flatMap((el, i) => {
      if (!el || typeof el.animate !== 'function') return []
      // Busy is twice as fast: 640, 910 and 1270 ms a radian for the pool, where calm is double that.
      const duration = Math.round(BEAT[reveal][i] / (pace === 'busy' ? 2 : 1))
      // A negative delay starts the layer part way through its beat. The
      // pulse begins at its dimmest, where the design's sine is a quarter turn on.
      const turns = (OFFSET[i] + Math.PI / 2) / (2 * Math.PI)
      return [el.animate(PULSE, { duration, iterations: Infinity, delay: -duration * turns })]
    })
    return () => running.forEach((animation) => animation.cancel())
  }, [calm, reveal, pace])

  return (
    <span
      aria-hidden="true"
      data-glass-dots={reveal}
      data-pace={pace}
      className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] ${className}`}
    >
      <span
        className="absolute inset-0"
        style={{ maskImage: MASK[reveal], WebkitMaskImage: MASK[reveal] }}
      >
        {LAYERS.map((layer, i) => (
          <span
            key={layer.name}
            ref={(el) => {
              layers.current[i] = el
            }}
            data-layer={layer.name}
            className="absolute inset-0 block"
            style={layerStyle(i, scale)}
          />
        ))}
      </span>
    </span>
  )
}
