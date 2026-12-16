import type { RefObject } from 'react'
import { useBox } from './use-box'

/** Room between the end of an axis's labels and the plot beside them, in pixels. */
export const AXIS_GAP = 6

/**
 * How much room a y axis's labels take left of the plot, gap included: `least`
 * pixels, or, when the widest label needs more, that. The widest is measured
 * from a `LabelProbe` given `probe`, so a label such as `$25,000` pushes the plot
 * over instead of running into it, and a short axis keeps the room it always had.
 * `least` until measured, and in jsdom, which lays nothing out.
 */
export function useAxisGutter(least: number): [RefObject<HTMLSpanElement | null>, number] {
  const [probe, box] = useBox<HTMLSpanElement>()
  return [probe, Math.max(least, Math.ceil(box.width) + AXIS_GAP)]
}
