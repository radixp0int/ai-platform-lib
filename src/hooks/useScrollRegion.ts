import { useEffect, useState } from 'react'
import { observeSize } from '../lib/observeSize'
import { tabbables } from '../lib/tabbables'

type Name = { 'aria-label'?: string; 'aria-labelledby'?: string }

/**
 * For a box that scrolls and may hold nothing to Tab to, where a keyboard could
 * not reach what is out of sight. While that is so, the box itself is a stop,
 * named by `name`. Spread the result on the box, and ring it inward
 * (`focus-visible:-outline-offset-2`), as what holds it may clip. Pass `false`
 * for `watch` while the box is known to hold a control, to spare the measuring.
 */
export function useScrollRegion(name: Name, watch = true) {
  const [node, ref] = useState<HTMLElement | null>(null)
  const [stop, setStop] = useState(false)

  useEffect(() => {
    if (!node || !watch) {
      setStop(false)
      return
    }
    const measure = () => {
      const scrolls =
        node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1
      setStop(scrolls && tabbables(node).length === 0)
    }
    // The box and what is in it can each change size, and what is in it can change.
    let unwatch = observeSize(measure, node, ...node.children)
    if (typeof MutationObserver === 'undefined') return unwatch
    const changes = new MutationObserver(() => {
      unwatch?.()
      unwatch = observeSize(measure, node, ...node.children)
    })
    changes.observe(node, {
      childList: true,
      subtree: true,
      attributeFilter: ['disabled', 'tabindex', 'hidden'],
    })
    return () => {
      changes.disconnect()
      unwatch?.()
    }
  }, [node, watch])

  return stop ? { ref, tabIndex: 0, role: 'group', ...name } : { ref }
}
