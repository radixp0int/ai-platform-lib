import { CircleInfoIcon } from '../icons'
import { Tooltip } from '../tooltip'
import type { InfoTipProps } from './types'

/**
 * The small "i" that explains something on hover, keyboard focus or a tap.
 * `InfoLabel` and `Field`'s `info` are both this beside their words.
 */
export function InfoTip({ className = '', name, info }: InfoTipProps) {
  return (
    <Tooltip
      className={className}
      tapToOpen
      content={<span className="block max-w-56 font-semibold">{info}</span>}
    >
      <button
        type="button"
        aria-label={`About ${name}: ${info}`}
        className="inline-grid size-4 place-items-center rounded-full text-ink-soft hover:text-ink-strong"
      >
        <CircleInfoIcon width={14} height={14} />
      </button>
    </Tooltip>
  )
}
