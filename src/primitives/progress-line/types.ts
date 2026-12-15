import type { HTMLAttributes } from 'react'

export type ProgressLineProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  /**
   * What is under way, "Signing out". It names the `progressbar`. Left out, the line is hidden from
   * assistive tech, for a host that already says it is busy.
   */
  label?: string
}
