import type { ReactNode } from 'react'
export type AccountMenuProps = {
  className?: string
  /** Who is signed in. `initials` fill the avatar; `detail` is the line under the name. */
  user: { name: string; initials: string; detail?: string }
  /** The account actions, in order. Choosing one closes the menu. */
  items: { id: string; label: string; hint?: string; icon?: ReactNode; onSelect: () => void }[]
  /** A row under the actions, such as a theme switch or a sign-out link. */
  footer?: ReactNode
  /** `avatar` is the round button for a dark rail; `row` is name and caption beside the avatar, for
   * a light panel. */
  trigger: 'avatar' | 'row'
  /** The second line of a `row` trigger. Defaults to `user.detail`. */
  caption?: string
  /** Accessible name of the panel that opens. Defaults to "Account". */
  label?: string
  /** Accessible name of the button. Defaults to "Account: " and the name. */
  triggerLabel?: string
  /** Accessible name of the list of actions. Defaults to "Account actions". */
  actionsLabel?: string
  /** Width of the panel in pixels. Defaults to 272. */
  popoverWidth?: number
  /** Shrinks a `row` trigger to its avatar from `lg` up, for a collapsed side menu. */
  collapsed?: boolean
}
