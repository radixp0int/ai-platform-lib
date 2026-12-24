import type { ReactNode } from 'react'
export type DescriptionListProps = {
  /** `[term, value]` pairs, in order. Terms must be unique. */
  rows: readonly (readonly [string, ReactNode])[]
  className?: string
  /** Classes on the wrapper of each pair. Defaults to `contents`, so the list's own grid lays out
   * terms and values. */
  rowClassName?: string
  /** Replaces the classes on each term. */
  termClassName?: string
  /** Replaces the classes on each value. */
  detailClassName?: string
}
