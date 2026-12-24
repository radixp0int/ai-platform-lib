import type { HTMLAttributes, ReactNode } from 'react'
import type { GlassDotsReveal } from '../../primitives/glass-dots'
import type { NavigateHandler } from '../../primitives/link'
import type { ModalSize } from '../../primitives/modal'

/** A dialog a footer link opens: a troubleshooting guide, a list of FAQs. */
export type FooterModal = {
  /** The dialog's heading. Defaults to the link's label. */
  title?: string
  /** A line under the heading. */
  description?: string
  /** What the dialog holds. The footer brings the frame, the close button and the focus. */
  content: ReactNode
  size?: ModalSize
  /** The spoken name of the close button. Defaults to `Close dialog`. */
  closeLabel?: string
}

/** A link to an address. */
export type FooterAnchor = {
  label: string
  /** A real address, so copy-link and open-in-new-tab work. */
  href: string
  /** Opens in a new tab, with a mark and a spoken note that says so. */
  external?: boolean
  modal?: never
}

/** A link that opens a dialog in place. It is a button, so it has no address. */
export type FooterModalLink = {
  label: string
  modal: FooterModal
  href?: never
  external?: never
}

export type FooterLink = FooterAnchor | FooterModalLink

/** One build in the footer, such as the UI's or the API's. */
export type FooterBuild = {
  /** What it is: `UI`, `API`. */
  label: string
  /**
   * The version or build id, as someone would read it out to support. Leave it
   * out while it is not known, such as an API that has not answered: the
   * footer shows a dash, and says `unavailable`.
   */
  value?: string
}

export type FooterProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  /**
   * The product's name. A full footer draws it beside the mark; a compact one draws
   * the mark alone, and the name is what a screen reader hears for it.
   */
  appName: string
  /** Where the mark and name go. Without it they are not a link. */
  homeHref?: string
  /** Who owns it, and since when: "© 2026 Acme, Inc.". The year is the host's, as the footer has no clock. */
  copyright: ReactNode
  /** The line after it. Defaults to `All rights reserved.`; `false` leaves it out. */
  rights?: string | false
  /**
   * Help and policy links, three or four, each with a unique label. A link with
   * an `href` goes there; a link with a `modal` opens it, as a button:
   * `Support` can open its FAQs.
   *
   * The footer does not know who is looking. A link for some people only, such
   * as a `Status` page for admins, is left out of this list by the host for
   * everyone else. That only keeps it out of sight: the page it goes to has to
   * check the role itself.
   */
  links?: FooterLink[]
  /** The name of the links' navigation landmark. Defaults to `Help and legal`. */
  linksLabel?: string
  /** The spoken note on a link that opens a new tab. Defaults to `opens in a new tab`. */
  externalLabel?: string
  /**
   * The builds someone reads out to support: the UI's and the API's. Set in
   * the mono face, and the footer's text can be selected whole with a click.
   */
  builds?: FooterBuild[]
  /** The spoken word for a build with no `value`. Defaults to `unavailable`. */
  unavailableLabel?: string
  /** Overrides the handler from `NavigateProvider` for the footer's own links. */
  onNavigate?: NavigateHandler
  /**
   * `brand` is the navy band of the top bar, in both modes, with the page
   * band's glass. `quiet` is the canvas with a hairline on top, for an app
   * whose bottom edge belongs to something else, such as a composer.
   */
  tone?: 'brand' | 'quiet'
  /**
   * The glass on a `brand` footer: dots on a lattice, shown only where the
   * light is. Defaults to `corner`, which keeps the light in the bottom-right
   * corner. `false` is the flat band. A `quiet` footer has no glass.
   */
  glass?: GlassDotsReveal | false
  /**
   * `full` is two rows with the name and its mark. `compact` is one row of
   * small print, builds and links, and leaves the name to the top bar above: it
   * keeps the mark.
   * `auto`, the default, is `compact` when the window is no wider than
   * `compactMaxWidth`: a smaller laptop or a tablet.
   * @oldValues full
   */
  density?: 'auto' | 'comfortable' | 'compact' | 'full'
  /** The widest window, in px, that `auto` calls compact. Defaults to 1366. */
  compactMaxWidth?: number
  /**
   * The mark: your logo in place of the platform's orb, as an `<svg>` or an
   * `<img>`. It is fitted to `markSize`. `null` draws no mark. A full footer
   * draws it beside the name; a compact one draws it alone.
   */
  mark?: ReactNode
  /** The mark's box, in px, square. Defaults to 20 when compact and 16 when full. */
  markSize?: number
  /**
   * `start` sets the small print at the start and the links at the end. `center`
   * centres everything: on one line when compact, in stacked lines when full.
   * Defaults to `start`.
   */
  align?: 'start' | 'center'
  /**
   * Classes for the content column. Defaults to `pageContainer`, the title
   * band's and the sections' column: centred, up to 1180px, and wider under the
   * Wide content width. Give your page's own column to match it, or `w-full px-6`
   * to span an app shell.
   */
  columnClassName?: string
  /**
   * `hover` (the default) underlines a link under the pointer or the focus.
   * `always` underlines every link, so it does not depend on colour to be seen.
   */
  linkUnderline?: 'hover' | 'always'
  /** The hairline over the builds in a full footer. Defaults to `true`. */
  showDivider?: boolean
}
