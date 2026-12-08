import type { LabelProbeProps } from './types'

/**
 * The widest of a chart's labels, out of sight, for `useLabelStep` to measure.
 * Drawn as generated content, so it is never text on the page. Its parent
 * should be positioned.
 */
export function LabelProbe({ labels, ref }: LabelProbeProps) {
  const widest = labels.reduce((a, b) => (b.length > a.length ? b : a), '')
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-label={widest}
      className="invisible absolute top-0 left-0 text-[11px] whitespace-nowrap after:content-[attr(data-label)]"
    />
  )
}
