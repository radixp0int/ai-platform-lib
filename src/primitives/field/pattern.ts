/**
 * Whether `value` breaks `pattern`, decided the way HTML decides it for an
 * `<input>`: the whole value has to match (`^(?:pattern)$`, with the `v` flag),
 * an empty value never breaks it, and a pattern that is not a valid expression
 * is ignored rather than failing everything.
 *
 * A `<textarea>` has no `pattern` of its own, so this is what gives it the same
 * meaning as the input's.
 */
export function failsPattern(value: string, pattern: string): boolean {
  if (value === '') return false
  try {
    return !new RegExp(`^(?:${pattern})$`, 'v').test(value)
  } catch {
    return false
  }
}

/**
 * Whether a text control's value breaks its `pattern`. An input asks the
 * browser, which is the authority on its own `type`s (a number or a checkbox
 * has no pattern); a textarea is checked with `failsPattern`.
 */
export function patternMismatch(
  control: HTMLInputElement | HTMLTextAreaElement,
  pattern: string | undefined,
): boolean {
  if (pattern === undefined) return false
  return control.tagName === 'TEXTAREA'
    ? failsPattern(control.value, pattern)
    : (control as HTMLInputElement).validity.patternMismatch
}
