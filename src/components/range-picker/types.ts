import type { ReactNode } from 'react'

export type RangeOption = { value: string; label: string }

/** A custom range with both ends chosen, as ISO `YYYY-MM-DD`. */
export type PickedRange = { from: string; to: string }

export type RangePickerLabels = {
  /** The entry that opens the popover, until a custom range is picked. */
  custom: string
  /** The popover's heading. */
  title: string
  /** Names the popover for a screen reader. */
  popover: string
  dates: string
  from: string
  to: string
  apply: string
  cancel: string
  /** Shown when an end is missing. */
  missing: string
  /** Shown when the first date is after the second. */
  reversed: string
}

export type RangePickerProps = {
  /** Names the control. */
  label: string
  /** The preset ranges, in order. A "Custom range" entry follows them. */
  options: RangeOption[]
  /** The picked preset, or `'custom'`. */
  value: string
  /** A preset was picked. */
  onValueChange: (value: string) => void
  /** The custom range: on its button while picked, and what the popover opens on. */
  range: PickedRange
  /** A custom range that passed the checks was applied. */
  onRangeChange: (range: PickedRange) => void
  /** The earliest and latest days that can be picked, inclusive. */
  min?: string
  /** The latest day that can be picked. */
  max?: string
  /** `range` (default) takes both ends in one field; `pair` gives From and To their own. */
  fields?: 'range' | 'pair'
  /** Why a whole range will not do. Its message wins over the built-in checks. */
  validate?: (range: PickedRange) => string | undefined
  /** The custom button's words while a custom range is picked. Default "Nov 2 – Nov 15". */
  formatRange?: (range: PickedRange) => string
  /** A line beside the popover's heading: "Back to Oct 26". */
  hint?: ReactNode
  /** `inverse` sits on a navy band. */
  tone?: 'default' | 'inverse'
  /** The popover's width in pixels. Default 340. */
  width?: number
  className?: string
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<RangePickerLabels>
}
