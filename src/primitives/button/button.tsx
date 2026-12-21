import { GlassDots } from '../glass-dots'
import { Spinner } from './spinner'
import { buttonClass } from './classes'
import type { ButtonProps } from './types'

/**
 * The text button for the core set.
 *
 * Presentational and uncontrolled: a `loading` flag draws the busy state, but the
 * caller owns the work and the wording. There is no `href` form. Something that navigates is a link, and `ButtonLink` is the
 * link drawn this way — swapping the element under a component that says
 * "button" is how keyboard semantics quietly break.
 *
 * Focus comes from the global `:focus-visible` outline in brand/tokens.css, so there
 * is no ring class here; adding one would double the indicator.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  trailingIcon,
  block = false,
  loading = false,
  type = 'button',
  className = '',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const cls = buttonClass({ variant, size, block, className })

  return (
    <button
      type={type}
      className={cls}
      {...rest}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest['aria-disabled']}
      data-loading={loading || undefined}
      // A busy button swallows the press, a submit button's included, so nothing runs twice.
      onClick={loading ? (event) => event.preventDefault() : onClick}
    >
      {variant === 'primary' && <GlassDots scale="small" className="dark:hidden" />}
      {loading ? (
        <span className="inline-grid shrink-0 place-items-center">
          <Spinner />
        </span>
      ) : (
        icon && <span className="inline-grid shrink-0 place-items-center">{icon}</span>
      )}
      {children}
      {trailingIcon && (
        <span className="inline-grid shrink-0 place-items-center">{trailingIcon}</span>
      )}
    </button>
  )
}
