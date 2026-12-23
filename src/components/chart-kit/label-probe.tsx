import type { LabelProbeProps } from './types'

const WIDE = 'MWmw@%'
const THIN = "ijlIt.,:;'!| "

/** About how wide a label draws, in ordinary letters: wide ones count for more, thin for less. */
function breadth(label: string): number {
  let sum = 0
  for (const letter of label) sum += WIDE.includes(letter) ? 1.6 : THIN.includes(letter) ? 0.5 : 1
  return sum
}

/**
 * The widest of a chart's labels, out of sight, for `useLabelStep` or
 * `useAxisGutter` to measure. Drawn as generated content, so it is never text
 * on the page. Its parent should be positioned: a long label runs off its left,
 * which, unlike the right, never makes the page scroll. `className` sets the type the
 * labels are drawn in where it differs from the default, such as `tabular-nums`.
 */
export function LabelProbe({ labels, ref, className = '' }: LabelProbeProps) {
  const widest = labels.reduce((a, b) => (breadth(b) > breadth(a) ? b : a), '')
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-label={widest}
      className={`invisible absolute top-0 right-0 text-label whitespace-nowrap after:content-[attr(data-label)] ${className}`}
    />
  )
}
