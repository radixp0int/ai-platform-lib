import type { ReactNode } from 'react'
import type { BreadcrumbEntry } from '../../primitives/breadcrumbs'

export type PageLoadingProps = {
  /** The page's title, as its band will show it. */
  title: string
  /** The trail above the title, as the page's band will show it. */
  breadcrumbs?: BreadcrumbEntry[]
  /** The status line under the title, read out as a status. Defaults to "Loading <title>…". */
  label?: string
  /**
   * How long to wait, in ms, before anything is drawn, so that a load that is
   * quick never flashes the fallback. 200 by default; 0 draws it at once.
   */
  delay?: number
  /**
   * The height of the page's own band, in px, so that the page does not jump
   * when it arrives. The default, 265, is the band of a page with a footer row,
   * as Insights has at a desktop width, and goes with the default skeleton. A page with a shorter
   * band passes its own.
   */
  bandHeight?: number
  /**
   * Draws a faint stand-in for the page's actions on the right of the title,
   * so that the title does not move when the real band arrives. Defaults to true.
   */
  withActions?: boolean
  /**
   * The page's own skeleton, lifted over the band. Defaults to a row of four
   * stat cards, a chart card beside a list card, and one wide card. Keep it
   * still and quiet: no shimmer.
   */
  children?: ReactNode
  className?: string
}
