import { AXIS_GAP } from './use-gutter'

const LABEL = 'absolute text-right text-label whitespace-nowrap text-ink-soft tabular-nums'

type Ticks = {
  ticks: readonly number[]
  format: (value: number) => string
}

/**
 * Gridlines measured up from the foot of the plot, each with its label in the
 * gutter to the left: for a chart drawn as columns. `peak` is the value at the
 * top of a plot `height` pixels tall.
 */
export function YGridFromFoot({
  ticks,
  format,
  peak,
  height,
  gutter,
}: Ticks & { peak: number; height: number; gutter: number }) {
  return ticks.map((t) => {
    const bottom = (t / peak) * height
    return (
      <span key={t} aria-hidden="true">
        <span className="absolute inset-x-0 h-px bg-line" style={{ bottom }} />
        <span
          className={`${LABEL} translate-y-1/2`}
          style={{ bottom, left: -gutter, width: gutter - AXIS_GAP }}
        >
          {format(t)}
        </span>
      </span>
    )
  })
}

/**
 * The labels alone, placed from the top, for a plot that draws its own lines.
 * `top` says where a value stands, and `room` is the gutter they sit in.
 */
export function YTickLabels({
  ticks,
  format,
  top,
  left,
  room,
}: Ticks & { top: (value: number) => string; left: number; room: number }) {
  return ticks.map((t) => (
    <span
      key={t}
      aria-hidden="true"
      className={`${LABEL} -translate-y-1/2`}
      style={{ top: top(t), left, width: room - AXIS_GAP }}
    >
      {format(t)}
    </span>
  ))
}
