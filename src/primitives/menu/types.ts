import type { HTMLAttributes, ReactNode } from 'react'

export type MenuProps = Omit<HTMLAttributes<HTMLDivElement>, 'role'> & {
  /** Names the menu for assistive technology. */
  'aria-label': string
  children: ReactNode
}

export type MenuItemProps = {
  /** The item's words. */
  label: ReactNode
  /** A quieter second line: what choosing this does. */
  hint?: ReactNode
  /** Glyph before the label. */
  icon?: ReactNode
  /** Anything after the label — a shortcut, a check mark. */
  trailing?: ReactNode
  /** Called when the item is chosen. The menu does not close itself. */
  onSelect: () => void
  /** Listed but cannot be chosen. */
  disabled?: boolean
  /** Given either way, the item is one choice of several: it reads as checked
   *  or not, and a checked one shows a tick. */
  checked?: boolean
  /** `danger` for an entry that removes or discards something. */
  tone?: 'default' | 'danger'
  className?: string
}
