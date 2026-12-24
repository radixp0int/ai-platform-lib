import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { LinkProps } from '../link'

/** `destructive` is the old name for `danger-solid` and goes after one release. */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'danger-solid'
  | 'inverse'
  | 'inverse-solid'
  | 'destructive'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg'
export type AdaptiveButtonCollapse = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /**
   * How much weight the button carries. Defaults to `secondary`.
   * @oldValues destructive
   */
  variant?: ButtonVariant
  /** Height and text size. Defaults to `md`. */
  size?: ButtonSize
  /** Glyph before the label. Sized by the caller, boxed by the button. */
  icon?: ReactNode
  /** Glyph after the label — a chevron on a menu trigger, say. */
  trailingIcon?: ReactNode
  /** Fills its container rather than hugging its label. */
  block?: boolean
  /**
   * Work is in flight. A spinner takes the place of the leading glyph, the
   * button is `aria-busy` and `aria-disabled`, and a press does nothing. It is
   * not natively `disabled`, so it keeps focus: a disabled button drops it, and
   * the person who pressed it is still there when the work ends. Say what is
   * happening in the label ("Saving…"); the button does not change its words.
   */
  loading?: boolean
  ref?: Ref<HTMLButtonElement>
}

export type ButtonLinkProps = Omit<LinkProps, 'variant'> & {
  /**
   * How much weight the link carries, on the same scale as `Button`.
   * @oldValues destructive
   */
  variant?: ButtonVariant
  /** Height and text size, on the same scale as `Button`. */
  size?: ButtonSize
  /** Glyph before the label. Sized by the caller, boxed by the link. */
  icon?: ReactNode
  /** Glyph after the label. */
  trailingIcon?: ReactNode
  /** Fills its container rather than hugging its label. */
  block?: boolean
}

export type AdaptiveButtonProps = Omit<
  ButtonProps,
  'children' | 'icon' | 'trailingIcon' | 'block' | 'aria-label'
> & {
  /** Visible at roomy widths and retained as the accessible name when compact. */
  label: string
  /** Required because compact mode has no visible text. */
  icon: ReactNode
  /** Nearest container width that switches the control to its icon-only box. */
  collapseAt?: AdaptiveButtonCollapse
  /** Defaults to `label`. Rendered by the shared portalled Tooltip. */
  tooltip?: ReactNode
  'aria-label'?: string
}
