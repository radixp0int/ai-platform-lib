import { glassBlue } from '../../primitives/glass-dots'
import type { PlatformBannerTone } from './types'

const DANGER =
  'bg-(--danger-700) dark:bg-[color-mix(in_oklab,var(--danger)_11%,var(--panel-solid))] [--banner-accent:var(--danger-fg)]'

/**
 * What each tone puts on the strip. Light mode is a solid fill with white ink,
 * the colour of a button and as loud as the tone calls for. Dark mode drops to
 * a tint of the panel with the tone kept in the glyph, the tag and a 2px edge
 * along the bottom, as the top bar drops to the panel colour: a slab of amber
 * over a dark canvas is a rendering fault, not a notice.
 *
 * `--banner-accent` is the colour the dark mode's glyph, tag and edge take.
 * The light fills keep white ink at 4.5:1 or better. The danger fill is the 700
 * step and not `danger-solid` (600): across the whole page, the button's red is
 * louder than an incident needs.
 */
export const TONES: Record<PlatformBannerTone, string> = {
  info: `${glassBlue} dark:bg-[color-mix(in_oklab,var(--brand-500)_16%,var(--panel-solid))] [--banner-accent:var(--brand-fg)]`,
  warning:
    'bg-warning dark:bg-[color-mix(in_oklab,var(--warning)_8%,var(--panel-solid))] [--banner-accent:var(--warning)]',
  danger: DANGER,
  error: DANGER,
  success:
    'bg-success dark:bg-[color-mix(in_oklab,var(--success)_9%,var(--panel-solid))] [--banner-accent:var(--success-fg)]',
}
