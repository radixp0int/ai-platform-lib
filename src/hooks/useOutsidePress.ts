import { useEffect, useRef } from 'react'

/**
 * While `active`, calls `onOutside` for a press that lands in none of the
 * elements `inside` returns. It reads the event's composed path, so it works in
 * a shadow root, where the target the document sees is only the root's host.
 */
export function useOutsidePress(
  active: boolean,
  inside: () => (Element | null | undefined)[],
  onOutside: (event: Event) => void,
  {
    type = 'pointerdown',
    capture = false,
  }: { type?: 'pointerdown' | 'mousedown'; capture?: boolean } = {},
) {
  // The listener is added once per opening, so it reads the latest of both from here.
  const latest = useRef({ inside, onOutside })
  latest.current = { inside, onOutside }

  useEffect(() => {
    if (!active) return
    const onPress = (event: Event) => {
      const path = event.composedPath()
      if (latest.current.inside().some((el) => el && path.includes(el))) return
      latest.current.onOutside(event)
    }
    const doc = latest.current.inside().find((el) => el)?.ownerDocument ?? document
    doc.addEventListener(type, onPress, capture)
    return () => doc.removeEventListener(type, onPress, capture)
  }, [active, type, capture])
}
