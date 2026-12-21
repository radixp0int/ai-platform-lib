import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent, Ref } from 'react'
import { mergeRefs } from '../../lib/mergeRefs'
import { patternMismatch } from './pattern'

type Control = HTMLInputElement | HTMLTextAreaElement

type Input<E extends Control> = {
  pattern?: string
  /** What the format is. HTML shows it with a pattern's message; here it is a textarea's native message. */
  title?: string
  ref?: Ref<E>
  onChange?: (event: ChangeEvent<E>) => void
  onBlur?: (event: FocusEvent<E>) => void
  onInvalid?: (event: FormEvent<E>) => void
}

/**
 * Only seen through `validationMessage` and the browser's own bubble, which no
 * component here draws; the words a person reads belong to the field's error.
 */
const NOT_MET = 'Does not match the requested format.'

/**
 * Makes `pattern` mean the same on every text control.
 *
 * An input checks its own pattern. A textarea cannot, so it is told: the hook
 * reports a mismatch through `setCustomValidity`, which is how the platform
 * lets any control say it is invalid. From then on `validity.valid`,
 * `checkValidity()`, `:invalid` and the `invalid` event treat the two alike, and
 * so does a wizard asking whether a step may be left.
 *
 * `invalid` is what the control shows, and it is held back until the person has
 * left the control or something asked it to report (an `invalid` event), so a
 * half-typed value is not marked wrong. After that it follows the value live.
 *
 * Give the returned `ref`, `onChange`, `onBlur` and `onInvalid` to the element,
 * after the caller's own props: each one calls the caller's handler as well.
 */
export function usePattern<E extends Control>({
  pattern,
  title,
  ref,
  onChange,
  onBlur,
  onInvalid,
}: Input<E>) {
  const control = useRef<E | null>(null)
  const told = useRef(false)
  const [broken, setBroken] = useState(false)
  const [reported, setReported] = useState(false)

  const check = (element: E) => {
    const bad = patternMismatch(element, pattern)
    if (element.tagName === 'TEXTAREA') {
      if (pattern !== undefined) {
        element.setCustomValidity(bad ? title || NOT_MET : '')
        told.current = true
      } else if (told.current) {
        // The pattern was taken away: the message must go with it.
        element.setCustomValidity('')
        told.current = false
      }
    }
    setBroken(bad)
  }

  // After every commit, so a value or pattern that changes from outside is seen too.
  useLayoutEffect(() => {
    if (control.current) check(control.current)
  })

  return {
    ref: useMemo(() => mergeRefs<E>(control, ref), [ref]),
    invalid: reported && broken,
    onChange: (event: ChangeEvent<E>) => {
      check(event.currentTarget)
      onChange?.(event)
    },
    onBlur: (event: FocusEvent<E>) => {
      if (pattern !== undefined) setReported(true)
      onBlur?.(event)
    },
    onInvalid: (event: FormEvent<E>) => {
      setReported(true)
      onInvalid?.(event)
    },
  }
}
