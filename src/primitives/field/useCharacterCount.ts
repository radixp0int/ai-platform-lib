import { useState } from 'react'
import type { ChangeEvent } from 'react'
import type { CountLabel } from './types'

type Input<E> = {
  value?: unknown
  defaultValue?: unknown
  onChange?: (event: ChangeEvent<E>) => void
  maxLength?: number
  showCount?: boolean
  countLabel?: CountLabel
}

/**
 * The length of a text control's value, for its counter.
 *
 * A controlled control is counted from its `value`; an uncontrolled one from
 * what is typed. The length is the string's `length`, which is what the native
 * `maxLength` counts as well, so the figure and the limit never disagree: an
 * emoji is two.
 */
export function useCharacterCount<E extends HTMLInputElement | HTMLTextAreaElement>({
  value,
  defaultValue,
  onChange,
  maxLength,
  showCount,
  countLabel,
}: Input<E>) {
  const [typed, setTyped] = useState(() => String(defaultValue ?? '').length)
  const length = value !== undefined ? String(value ?? '').length : typed
  return {
    onChange: showCount
      ? (event: ChangeEvent<E>) => {
          setTyped(event.target.value.length)
          onChange?.(event)
        }
      : onChange,
    count:
      showCount && maxLength !== undefined ? { length, max: maxLength, label: countLabel } : null,
  }
}
