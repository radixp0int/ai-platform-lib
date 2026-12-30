import { useRef } from 'react'
import { FilterChip } from '../../primitives/filter-chip'
import type { ChipSpec } from './filterModel'

/** Every filter in force, as chips to remove: under "Nothing matches", and in the panel
 * when the search box has folded them into the count. */
export function AppliedChips({
  chips,
  removeLabel,
  className,
  onEmptied,
}: {
  chips: ChipSpec[]
  removeLabel: (name: string) => string
  className: string
  /** The last chip is about to go, or the list with it: somewhere else to put focus. */
  onEmptied?: () => void
}) {
  const list = useRef<HTMLUListElement>(null)
  const remove = (index: number) => {
    // The button pressed is about to leave the page; keep focus beside where it was.
    const buttons = list.current?.querySelectorAll<HTMLButtonElement>('button')
    const next = buttons?.[index + 1] ?? buttons?.[index - 1]
    if (next) next.focus()
    else onEmptied?.()
    chips[index].remove()
  }
  return (
    <ul ref={list} className={className}>
      {chips.map((chip, index) => {
        // The chip draws its own colon after a field name. A phrase ("name is") is
        // not a field name, so it stays part of the label.
        const prefix = chip.prefix.endsWith(':') ? chip.prefix.slice(0, -1) : undefined
        const value = chip.prefix && !prefix ? `${chip.prefix} ${chip.text}` : chip.text
        return (
          <li key={chip.id} title={chip.name} className="max-w-full min-w-0">
            <FilterChip
              prefix={prefix}
              label={value}
              onRemove={() => remove(index)}
              removeLabel={removeLabel(chip.name)}
              // A long value wraps rather than pushing its × out of a narrow panel.
              // The field's name before it stays whole.
              className={`wrap-anywhere ${prefix ? '*:first:shrink-0 *:first:whitespace-nowrap' : ''}`}
            />
          </li>
        )
      })}
    </ul>
  )
}
