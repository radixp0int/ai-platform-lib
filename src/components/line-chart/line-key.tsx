import { DASH } from './dash'
import type { LineKeyProps } from './types'

/** A short line in the series' dash, for a legend or a tooltip row. */
export function LineKey({ dash = 'solid' }: LineKeyProps) {
  return (
    <svg width="18" height="8" aria-hidden="true" className="shrink-0 text-accent">
      <path
        d="M1,4 H17"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={DASH[dash]}
      />
    </svg>
  )
}
