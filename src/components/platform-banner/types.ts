import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react'
import type { AlertTone } from '../../primitives/alert'
import type { NavigateHandler } from '../../primitives/link'

export type PlatformBannerTone = AlertTone

/** The one thing to do about the notice, as a link to an address. */
export type PlatformBannerLinkAction = {
  label: ReactNode
  /** A real address, so copy-link and open-in-new-tab work. */
  href: string
  /** Opens in a new tab, with a mark and a spoken note that says so. */
  external?: boolean
  onClick?: never
}

/** The one thing to do about the notice, as a button: "Refresh", "Switch region". */
export type PlatformBannerButtonAction = {
  label: ReactNode
  onClick: MouseEventHandler<HTMLButtonElement>
  href?: never
  external?: never
}

export type PlatformBannerAction = PlatformBannerLinkAction | PlatformBannerButtonAction

export type PlatformBannerProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /**
   * What kind of notice it is, and so how loud.
   *
   * - `info`: the platform speaking, such as a release or a change of plan. The
   *   one tone with glass.
   * - `warning`: something planned that will get in the way, such as maintenance.
   * - `error`: something is wrong now, such as an incident.
   * - `success`: it was wrong and is fixed.
   *
   * Defaults to `info`.
   * @oldValues error
   */
  tone?: PlatformBannerTone
  /**
   * The kind, in words: `New`, `Maintenance`, `Incident`, `Resolved`. Tone is
   * never the only signal, so give one whenever the message itself does not
   * say what kind of notice this is.
   */
  label?: ReactNode
  /** The message: what is happening and what it means for the reader, in a sentence or two. */
  children: ReactNode
  /**
   * When it happens, or since when: `Sat 19 Dec, 02:00–04:00 UTC`. Set in the
   * mono face, so a window reads the same to everyone. The banner has no
   * clock and does no date maths: the host writes it, in the reader's zone or
   * with the zone named.
   */
  when?: ReactNode
  /** The one thing to do next. A link when it goes somewhere, a button when it does something. */
  action?: PlatformBannerAction
  /** Present to add a dismiss button. Leave it off for a notice that must stay up, such as an incident. */
  onDismiss?: MouseEventHandler<HTMLButtonElement>
  /** The spoken name of the dismiss button. Defaults to `Dismiss`. */
  dismissLabel?: string
  /** The spoken note on an action that opens a new tab. Defaults to `opens in a new tab`. */
  externalLabel?: string
  /** Overrides the tone's glyph; `false` removes it. */
  icon?: ReactNode | false
  /**
   * Draws the glass on an `info` banner, in light mode: the lattice of dots
   * the top bar's band and the primary button wear. Other tones are flat, and
   * so is dark mode. Defaults to `true`.
   */
  glass?: boolean
  /** Overrides the handler from `NavigateProvider` for the action's link. */
  onNavigate?: NavigateHandler
}
