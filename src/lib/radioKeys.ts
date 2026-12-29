import type { KeyboardEvent } from 'react'

/**
 * The keyboard of a radio group built from buttons, as the browser's own radios
 * have it: Tab stops once, on the chosen one, and the arrows move from there,
 * choosing as they go. Put this on the `radiogroup`, and `radioTabIndex` on
 * each `radio`.
 */
export function radioKeys(event: KeyboardEvent<HTMLElement>) {
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!by || event.altKey || event.ctrlKey || event.metaKey) return
  const radios = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')]
  const at = radios.indexOf(event.target as HTMLElement)
  if (at === -1) return
  event.preventDefault()
  const next = radios[(at + by + radios.length) % radios.length]
  next.focus()
  next.click()
}

/** The chosen radio takes Tab; with none chosen, the first does. */
export function radioTabIndex(
  options: readonly { id: string }[],
  value: string | null | undefined,
  index: number,
): 0 | -1 {
  const chosen = options.findIndex((option) => option.id === value)
  return index === Math.max(chosen, 0) ? 0 : -1
}
