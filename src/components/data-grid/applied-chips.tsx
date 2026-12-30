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
      {chips.map((chip, index) => (
        <li key={chip.id} title={chip.name}>
          <FilterChip
            // The chip draws its own colon after a field name. A phrase ("name is") is
            // not a field name, so it stays part of the label.
            prefix={chip.prefix.endsWith(':') ? chip.prefix.slice(0, -1) : undefined}
            label={
              chip.prefix && !chip.prefix.endsWith(':') ? `${chip.prefix} ${chip.text}` : chip.text
            }
            onRemove={() => remove(index)}
            removeLabel={removeLabel(chip.name)}
          />
        </li>
      ))}
    </ul>
  )
}
