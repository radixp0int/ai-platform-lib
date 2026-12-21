import type { MouseEvent } from 'react'

/** What inside a box answers a press of its own: a button, a link, another field. */
const TAKES_ITS_OWN_PRESS = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'label',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
  '[role="button"]',
  '[role="link"]',
].join(',')

/**
 * The `onMouseDown` of a box drawn around an `<input>`: `TextInput`, the typed
 * `DateField` and `Omnibox` put the border, the padding, an icon, chips and a
 * hint on a shell, so the input is smaller than what a person sees as the field.
 * A press on the rest of the shell would otherwise land on nothing and leave
 * focus on the page.
 *
 * It sends that press to the input, as a press in the input would: focus goes
 * there, and the caret goes to the start when the press was left of the text and
 * to the end when it was right of it. A press above or below the text leaves the
 * caret where the browser puts it on focus. The shell should also say
 * `cursor-text`.
 *
 * It leaves alone a press the browser should handle, so a clear button still
 * clears and a press in the input still places the caret, selects a word or
 * starts a drag. That is a press on the input, on a button, link or other
 * control inside the shell, or any button but the main one. A box whose input is
 * disabled, or that has no input among its children (a date field that opens a
 * calendar from a button), is left alone too.
 *
 * Returns whether it took the press, for a field that does more once it has
 * focus.
 */
export function focusBoxInput(event: MouseEvent<HTMLElement>): boolean {
  if (event.button !== 0 || event.defaultPrevented) return false
  const box = event.currentTarget
  const own = (event.target as Element).closest(TAKES_ITS_OWN_PRESS)
  if (own && own !== box && box.contains(own)) return false
  const input = Array.from(box.children).find(
    (child): child is HTMLInputElement =>
      child.tagName === 'INPUT' && (child as HTMLInputElement).type !== 'hidden',
  )
  if (!input || input.disabled) return false

  // Held back, the press would drop focus on the page and blur this field on
  // the way. Focus the input here instead; the text keeps its selection rules.
  event.preventDefault()
  input.focus()
  const { left, right } = input.getBoundingClientRect()
  const caret = event.clientX <= left ? 0 : event.clientX >= right ? input.value.length : null
  // Fields such as `type="email"` have no caret to place.
  if (caret !== null && input.selectionStart !== null) input.setSelectionRange(caret, caret)
  return true
}
