import { InfoTip } from './info-tip'
import type { InfoLabelProps } from './types'

/** A label with a small "i" that explains it on hover, focus or tap. */
export function InfoLabel({ label, info }: InfoLabelProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {label}
      <InfoTip name={label.toLowerCase()} info={info} />
    </span>
  )
}
