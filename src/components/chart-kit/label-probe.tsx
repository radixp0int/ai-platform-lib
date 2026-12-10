import type { LabelProbeProps } from './types'

/**
 * The widest of a chart's labels, out of sight, for `useLabelStep` or
 * `useAxisGutter` to measure. Drawn as generated content, so it is never text
 * on the page. Its parent should be positioned. `className` sets the type the
 * labels are drawn in where it differs from the default, such as `tabular-nums`.
 */
export function LabelProbe({ labels, ref, className = '' }: LabelProbeProps) {
  const widest = labels.reduce((a, b) => (b.length > a.length ? b : a), '')
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-label={widest}
      className={`invisible absolute top-0 left-0 text-label whitespace-nowrap after:content-[attr(data-label)] ${className}`}
    />
  )
}
