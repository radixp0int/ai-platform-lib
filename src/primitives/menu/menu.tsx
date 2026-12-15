import type { KeyboardEvent } from 'react'
import type { MenuProps } from './types'

/**
 * A list of actions, usually inside a `Popover`.
 *
 * It owns the keyboard: Up and Down move between items, Home and End jump to
 * the ends, and Tab leaves the list. What an item does, and closing whatever
 * the menu sits in, are the host's.
 */
export function Menu({ className = '', onKeyDown, children, ...rest }: MenuProps) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)'),
    ]
    if (items.length === 0) return
    // The menu's own root, not the page: inside a shadow root (the chat widget)
    // the page only knows that the host has focus.
    const tree = event.currentTarget.getRootNode() as Document | ShadowRoot
    const at = items.indexOf(tree.activeElement as HTMLElement)
    const next =
      event.key === 'ArrowDown'
        ? items[(at + 1) % items.length]
        : event.key === 'ArrowUp'
          ? items[(at - 1 + items.length) % items.length]
          : event.key === 'Home'
            ? items[0]
            : event.key === 'End'
              ? items[items.length - 1]
              : null
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  return (
    <div role="menu" onKeyDown={move} className={`flex flex-col gap-0.5 ${className}`} {...rest}>
      {children}
    </div>
  )
}

/**
 * A rule between groups of items — before a destructive one, say. Arrow keys
 * pass over it.
 */
export function MenuSeparator({ className = '' }: { className?: string }) {
  return <div role="separator" className={`mx-2 my-1 h-px bg-line ${className}`} />
}
