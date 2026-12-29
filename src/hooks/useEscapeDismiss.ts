import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import { focused, tabbables } from '../lib/tabbables'

type Press = Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'preventDefault'>

/**
 * Escape for a menu drawn inside its own wrapper: it closes, and focus goes back
 * to the wrapper's first control, the trigger, if it was in the menu. Put the
 * returned handler on the wrapper, so the press is claimed before anything
 * around it (a dialog, the chat widget) takes it as its own. A press with focus
 * elsewhere, after opening with a mouse, closes it too.
 */
export function useEscapeDismiss(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  close: () => void,
) {
  // React's event or the browser's: ancestors read `defaultPrevented` from whichever
  // they were given, and React's copy does not follow the browser's.
  const dismiss = useRef((_: Press) => {})
  dismiss.current = (event) => {
    if (!open || event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    const wrapper = root.current
    // Before the menu goes: the focused control goes with it.
    if (wrapper?.contains(focused(wrapper))) tabbables(wrapper)[0]?.focus()
    close()
  }

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => dismiss.current(event)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (event: ReactKeyboardEvent) => dismiss.current(event)
}
