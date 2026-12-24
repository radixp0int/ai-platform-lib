import type { CSSProperties } from 'react'
import type { FacetRowModel } from '../facetRules'

export type FacetRowProps = {
  className?: string
  /** The value to draw, with its count and state. */
  row: FacetRowModel
  /** Counts are mid-flight: show a bar, keep the row clickable. */
  refreshing: boolean
  /** The count at the end of the row. Defaults to `true`. */
  showCount?: boolean
  /** How the count reads. */
  countText?: (count: number | null | undefined) => string
  /** What a screen reader hears for the count. */
  resultsText?: (count: number) => string
  /** Ticks or unticks the value. */
  onToggle: (value: string) => void
  /** Fixed height, for rows inside a virtual window. */
  height?: number
  /** Set on virtualized rows, where only a slice of the list is in the tree. */
  posInSet?: number
  /** With `posInSet`: how many rows the whole list has. */
  setSize?: number
  style?: CSSProperties
  /** Position in the list, used to move focus between rows. */
  index?: number
  /** Set by a list that keeps one row in the tab order. */
  tabIndex?: number
  /** Called when the row takes focus. */
  onFocus?: () => void
}
