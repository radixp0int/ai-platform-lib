import type { GapMaskProps } from './types'

/**
 * Cuts a 2px gap along each of `cuts` (SVG path data) out of whatever is drawn
 * with `mask="url(#id)"`. The gap is truly empty, so it shows the surface the
 * chart sits on, whatever that is, in light and dark: touching slices or bands
 * stay apart without painting a guess at the background.
 */
export function GapMask({ id, box, cuts, width = 2 }: GapMaskProps) {
  const [x, y, w, h] = box
  return (
    <mask id={id} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
      <rect x={x} y={y} width={w} height={h} fill="white" />
      {cuts.map((d, k) => (
        <path
          key={k}
          d={d}
          fill="none"
          stroke="black"
          strokeWidth={width}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </mask>
  )
}
