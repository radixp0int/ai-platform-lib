import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * The element `ref` is on, or `null` while it is on none. A ref doesn't say when
 * it is filled, and a chart that mounts empty draws its plot only once it has
 * data, so this looks after every render. Read before the browser paints.
 */
export function useAttached<T extends HTMLElement>(ref: RefObject<T | null>): T | null {
  const [element, setElement] = useState<T | null>(null)
  // No dependency list: nothing else says the ref was filled. It settles at once,
  // as it sets only an element it doesn't already hold.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (ref.current !== element) setElement(ref.current)
  })
  return element
}
