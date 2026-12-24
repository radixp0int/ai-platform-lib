import type { ButtonHTMLAttributes, Ref } from 'react'

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Size of the hit area. Defaults to `md`. */
  size?: 'sm' | 'md' | 'lg'
  /** Outline of the button. Defaults to `circle`. */
  shape?: 'circle' | 'rounded'
  /** Draws the button as on, for a toggle or an open panel. */
  active?: boolean
  /**
   * For a button sitting on a solid colour, as the × of a banner does: white in
   * light mode, where the fill is the tone's own. In dark mode the fill is a
   * tint of the panel and the button is the usual ghost.
   */
  inverse?: boolean
  /** Spread onto the button with the rest of the props — React 19 passes a
   *  ref like any other, so no forwardRef wrapper is needed. Callers that
   *  restore focus to a trigger (a menu button, say) need it. */
  ref?: Ref<HTMLButtonElement>
}
