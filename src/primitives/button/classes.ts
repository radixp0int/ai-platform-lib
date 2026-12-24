import { glassBlue } from '../glass-dots/glass-blue'
import type { ButtonSize, ButtonVariant } from './types'

/**
 * Heights, not padding — the same rule `IconButton` encodes, for the same
 * reason: a target's size must not depend on what the caller put inside it.
 *
 *   xs  28  a button inside a strip that is itself one line tall, such as a banner
 *   sm  32  dense toolbars and table footers
 *   md  36  the default
 *   lg  44  Apple HIG touch minimum — primary actions and touch-first screens
 *
 * `sm`, `md` and `lg` match `IconButton`'s boxes exactly so the two sit on one
 * row without a half-pixel step. `xs` has no icon-only twin.
 */
const sizes: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.75 text-xs gap-1.25',
  sm: 'h-8 px-3 text-ui-xs gap-1.5',
  md: 'h-9 px-4 text-ui-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
}

/**
 * `primary` is the one solid brand fill. It deliberately uses `--brand-solid`
 * and not `--action`: `--action` is the composer's send button and nothing
 * else (see brand.css §1), and spreading it across every table and dialog
 * button is exactly the "one saturated control per field" rule being broken.
 *
 * In light mode `primary` is a small blue rectangle with the glass treatment: a
 * gradient on brand-600 and, drawn by `Button` and `ButtonLink`, `GlassDots`
 * at half scale. In dark mode the fill is near white (brand.css §2), so it is
 * the plain fill there.
 *
 * `inverse` is for buttons sitting ON a brand fill — the bulk bar, a banner.
 * It exists as a variant rather than a className override because Tailwind
 * resolves conflicting utilities by stylesheet order, not by the order they
 * appear in the attribute: passing `bg-on-brand-solid/16` next to the
 * `secondary` variant's `bg-panel-solid` is a coin toss, and the losing side
 * of it is white text on a white fill.
 *
 * `inverse-solid` is the one primary action on a brand band (PageBand's "Add a
 * tenant"): a white fill with brand ink. It stays white in dark mode, where
 * the band is a dark panel, so the band's main action reads the same in both.
 *
 * `danger` tints rather than fills. A destructive action wants to be findable,
 * not the loudest thing on the page. `danger-solid` is the solid treatment and
 * belongs at the confirmation boundary, after intent has already been stated.
 */
const DANGER_SOLID = 'bg-danger-solid text-on-danger-solid hover:bg-danger-solid-hover'

const variants: Record<ButtonVariant, string> = {
  primary: `bg-brand-solid text-on-brand-solid hover:bg-brand-fg-hover ${glassBlue}`,
  secondary: 'border border-line bg-panel-solid text-ink hover:bg-tint/6',
  ghost: 'text-ink-soft hover:bg-tint/8 hover:text-ink-strong',
  danger: 'border border-line bg-panel-solid text-danger-fg hover:bg-danger/10',
  'danger-solid': DANGER_SOLID,
  destructive: DANGER_SOLID,
  inverse:
    'border border-transparent bg-on-brand-solid/16 text-on-brand-solid hover:bg-on-brand-solid/28',
  'inverse-solid': 'border border-transparent bg-white text-brand-900 hover:bg-brand-100',
}

/** The class string a button is drawn with — shared by `Button` and
 *  `ButtonLink`, so an action and a link that looks like one cannot drift. */
export function buttonClass({
  variant = 'secondary',
  size = 'md',
  block = false,
  className = '',
}: {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  className?: string
}): string {
  // The dots sit in the button, so it has to be their frame — unless the caller
  // has already placed it, and `relative` would undo that.
  const frame = variant === 'primary' && !/(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className)
  return [
    'inline-flex shrink-0 items-center justify-center rounded-control font-bold whitespace-nowrap transition',
    frame ? 'relative' : '',
    'disabled:pointer-events-none disabled:opacity-40 data-loading:pointer-events-none',
    sizes[size],
    variants[variant],
    block ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')
}
