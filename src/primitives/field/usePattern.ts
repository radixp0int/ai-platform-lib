import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, FormEvent, Ref } from 'react'
import { mergeRefs } from '../../lib/mergeRefs'
import { patternMismatch } from './pattern'

type Control = HTMLInputElement | HTMLTextAreaElement

type Input<E extends Control> = {
  pattern?: string
  /**
   * What is wrong when the pattern is not met, written as a message ("Use letters
   * and digits only."). A `Field` draws it as the error; a textarea's native
   * `validationMessage` is the same words.
   */
  title?: string
  ref?: Ref<E>
  onChange?: (event: ChangeEvent<E>) => void
  onBlur?: (event: FocusEvent<E>) => void
  onInvalid?: (event: FormEvent<E>) => void
}

/** What a pattern that is not met says when the control was given no `title`. */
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
 * `message` is what to say about it, `title` or a plain default, and is null
 * exactly when `invalid` is false; give it to `useFieldControl` as `problem` so a
 * `Field` can draw it.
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

  const invalid = reported && broken

  return {
    ref: useMemo(() => mergeRefs<E>(control, ref), [ref]),
    invalid,
    message: invalid ? title || NOT_MET : null,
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
