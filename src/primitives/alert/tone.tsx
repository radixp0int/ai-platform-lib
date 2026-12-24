import type { ReactNode } from 'react'
import { CircleCheckIcon, CircleInfoIcon, CircleXIcon, TriangleAlertIcon } from '../icons'
import type { AlertTone } from './types'

const GLYPHS = {
  info: CircleInfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  danger: CircleXIcon,
  error: CircleXIcon,
} as const satisfies Record<AlertTone, typeof CircleInfoIcon>

/**
 * The glyph each tone wears, so a tone is never only a colour. Shared by every
 * component that takes a tone (`Alert`, `Notice`, `PlatformBanner`), so a tone
 * has the same glyph wherever it appears.
 */
export function toneGlyph(tone: AlertTone, size = 16): ReactNode {
  const Glyph = GLYPHS[tone]
  return <Glyph width={size} height={size} />
}

/**
 * The small capital tag that names a state in words (`New`, `Maintenance`, a
 * `Notice`'s label), so tone is never the only signal. The shape and type
 * only: the caller brings the fill and the ink.
 */
export const TONE_TAG =
  'h-5 max-w-full min-w-0 truncate rounded-[5px] px-1.5 text-label-sm leading-5 font-black tracking-[0.07em] uppercase'

/**
 * How a screen reader hears a tone arrive: a problem interrupts (`alert`), the
 * rest wait their turn (`status`). A caller can still pass its own `role`.
 */
export function toneRole(tone: AlertTone): 'alert' | 'status' {
  return tone === 'danger' || tone === 'error' ? 'alert' : 'status'
}
