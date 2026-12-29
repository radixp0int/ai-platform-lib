import { useId, type ReactNode } from 'react'
import { CheckIcon } from '../../primitives/icons'
import { radioKeys, radioTabIndex } from '../../lib/radioKeys'

export type TileOption = {
  id: string
  label: string
  /** A drawing of the choice. It should be a `block` element, about 52px tall. */
  preview: ReactNode
  /** A line inside the tile, under its name. */
  hint?: string
}

/**
 * A radio group of picture tiles: the palette picker and the content width
 * picker are both one. The chosen tile carries a ring and a tick, so the choice
 * does not rest on colour alone. Not exported from the package.
 */
export function TileRadioGroup({
  label,
  options,
  value,
  onValueChange,
  className = '',
}: {
  label: string
  options: TileOption[]
  value: string
  onValueChange: (id: string) => void
  /** The grid's columns. */
  className?: string
}) {
  const auto = useId()

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={radioKeys}
      className={`grid gap-2.5 ${className}`}
    >
      {options.map((option, index) => {
        const on = option.id === value
        const labelId = `${auto}-${option.id}-label`
        const hintId = `${auto}-${option.id}-hint`
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={radioTabIndex(options, value, index)}
            aria-labelledby={labelId}
            aria-describedby={option.hint ? hintId : undefined}
            onClick={() => onValueChange(option.id)}
            className={`flex min-w-0 flex-col gap-2 rounded-surface p-2 text-left transition ${
              on ? 'ring-2 ring-accent' : 'ring-1 ring-line hover:ring-ink-soft/50'
            }`}
          >
            {option.preview}
            <span className="flex items-center justify-between gap-2 text-ui-xs font-bold text-ink-strong">
              <span id={labelId} className="truncate">
                {option.label}
              </span>
              {on && (
                <span
                  aria-hidden
                  className="grid size-4 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
                >
                  <CheckIcon width={10} height={10} />
                </span>
              )}
            </span>
            {option.hint && (
              <span id={hintId} className="text-xs leading-snug text-ink-soft">
                {option.hint}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
