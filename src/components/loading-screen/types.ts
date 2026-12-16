import type { ReactNode } from 'react'
import type { BreadcrumbEntry } from '../../primitives/breadcrumbs'

export type LoadingScreenProps = {
  /**
   * What is loading: "Insights", or the name of a micro-frontend. It is the
   * title of the band and the subject of the status line ("Loading Insights…").
   * Leave it out when the host does not know, and the band says "Loading".
   */
  name?: string
  /** A trail above the title, when the host knows where the page sits. */
  breadcrumbs?: BreadcrumbEntry[]
  /** The status line, read out as a status. Defaults to "Loading <name>…". */
  label?: string
  /**
   * How long to wait, in ms, before anything is drawn, so that a load that is
   * quick never flashes the screen. 300 by default, because React holds a
   * `Suspense` boundary's content back for 300 ms after its fallback has
   * appeared, and a shorter delay would show the screen for the tail of a quick
   * load. 0 draws it at once.
   */
  delay?: number
  /**
   * The band's height in px, for a host that knows how tall the real band will
   * be and wants no jump when it arrives. By default the band is as tall as its
   * words.
   */
  bandHeight?: number
  /**
   * Draws a faint stand-in for actions on the right of the title, so that the
   * title does not move when a band with actions arrives. Defaults to false.
   */
  withActions?: boolean
  /**
   * What stands in for the content under the band. Defaults to a plain skeleton
   * of cards that fits any page: two side by side and one wide. Pass your own
   * for a page whose layout is known, or `null` for none. Keep it still and
   * quiet: no shimmer.
   */
  children?: ReactNode
  className?: string
}
