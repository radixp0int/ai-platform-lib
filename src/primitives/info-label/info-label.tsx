import { CircleInfoIcon } from '../icons'
import { Tooltip } from '../tooltip'
import type { InfoLabelProps } from './types'

/** A label with a small "i" that explains it on hover or focus. */
export function InfoLabel({ label, info }: InfoLabelProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {label}
      <Tooltip content={<span className="block max-w-56 font-semibold">{info}</span>}>
        <button
          type="button"
          aria-label={`About ${label.toLowerCase()}: ${info}`}
          className="inline-grid size-4 place-items-center rounded-full text-ink-soft hover:text-ink-strong"
        >
          <CircleInfoIcon width={14} height={14} />
        </button>
      </Tooltip>
    </span>
  )
}
