import type { HTMLAttributes, ReactNode } from 'react'
import type { BreadcrumbEntry } from '../../primitives/breadcrumbs'
export type PageHeaderProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** The page's heading, an `h1`. */
  title: ReactNode
  /** A line under the heading. */
  description?: ReactNode
  /** Classes on the heading. */
  titleClassName?: string
  /** Classes on the description. */
  descriptionClassName?: string
}

/** One figure in the strip that PageBand's Details link opens. */
export type PageBandStat = {
  label: ReactNode
  value: ReactNode
  /** A line under the value: "Oldest sent 23 days ago". */
  note?: ReactNode
  /** Makes the figure a button, say to filter the list below to it. */
  onSelect?: () => void
}

export type PageBandDetails = {
  /**
   * Why someone might open the strip, drawn in the attention colour before
   * the link: "5 need a look". Leave it out when nothing needs anyone.
   */
  summary?: ReactNode
  /** The figures the strip shows, left to right. Four fit on one row. */
  stats: PageBandStat[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The link's words. Default "Show details" and "Hide details". */
  showLabel?: string
  hideLabel?: string
}

export type PageBandProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** The band's heading. */
  title: ReactNode
  /** A line under the heading. */
  description?: ReactNode
  /** The trail above the title. Drawn in the inverse tone, for the band. */
  breadcrumbs?: BreadcrumbEntry[]
  /**
   * The page's own actions, on the right of the band. Use Button's `inverse`
   * for secondary actions and `inverse-solid` for the one primary action.
   */
  actions?: ReactNode
  /**
   * A row of labelled facts under the description: "Owner", "Version". For a
   * page about one thing, such as a workflow.
   */
  facts?: { label: string; value: ReactNode }[]
  /** A "Show details" link at the end of the description, and the strip it opens. */
  details?: PageBandDetails
  /**
   * `center` centres the title and its line over a page whose body is one
   * centred column — a chat's greeting over its composer. The trail stays at
   * the start, and actions go under the line. Defaults to `start`.
   */
  align?: 'start' | 'center'
  /**
   * How wide the page's column is. `full` is the usual 1180px column, and grows
   * under the Wide content width. `compact` narrows the title, the steps and the
   * body together to about 900px, for a short form or flow such as a Wizard whose
   * fields fit in one column. It stays compact under Wide. Defaults to `full`.
   */
  width?: 'full' | 'compact'
  /**
   * Where what is lifted over the band sits. `top` keeps the band as short as its
   * words. `middle` grows the band with the window, so the first thing lifted
   * over it sits in the middle of the screen: for a page that starts on one box,
   * such as a new chat. There the page body also takes the height left over, so
   * a child can fill it. Defaults to `top`.
   */
  placement?: 'top' | 'middle'
  /**
   * The glass on the band: a gradient from the top bar's colour, and dots that
   * move on a lattice, shown only where the light is. `waves` sends slow waves
   * from the bottom corners while the center stays quiet. `corner` fixes the
   * light to the bottom-right corner, so the dots show there and the rest of
   * the band is flat. `pool` is a soft pool of light that follows the pointer
   * over the band, and drifts on its own when the pointer is elsewhere.
   * `false` is the flat band. Defaults to `waves`.
   *
   * All three stand still under `prefers-reduced-motion`.
   */
  glass?: 'corner' | 'pool' | 'waves' | false
  /**
   * A row along the bottom of the band, under a hairline: the heading of the
   * first section and links that jump down the page, as on Insights. The page
   * body still lifts over the band below it.
   */
  footer?: ReactNode
  /**
   * The page body. Its top edge lifts over the bottom of the band, so the
   * first card overlaps it.
   */
  children?: ReactNode
}
