import type { ReactElement, ReactNode } from 'react'

export type TooltipPlacement = 'top' | 'bottom'

export type TooltipProps = {
  className?: string
  /** Short supplementary text. The trigger still needs its own accessible name. */
  content: ReactNode
  children: ReactElement<{ 'aria-describedby'?: string }>
  /** Which side of the trigger it opens on. Defaults to `top`. */
  placement?: TooltipPlacement
  /** Never opens. */
  disabled?: boolean
  /** Pointer-hover delay. Keyboard focus always opens immediately. */
  delay?: number
  /**
   * Also opens on a touch or pen tap, and closes on the next tap anywhere else.
   * Hover and keyboard focus are not there on a phone, so a tooltip that holds
   * something worth reading (an "i" beside a field) needs this.
   */
  tapToOpen?: boolean
}
