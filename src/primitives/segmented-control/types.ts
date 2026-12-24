import type { ReactNode } from 'react'
export type SegmentedControlProps = {
  /** Accessible name of the group. */
  label: string
  /** The selected option's value, controlled. */
  value: string
  /** The segments, in order. */
  options: { value: string; label: ReactNode; disabled?: boolean }[]
  /** Called with the picked option's value. */
  onValueChange: (value: string) => void
  /**
   * `inverse` draws the control for a brand band (PageBand's date range): a
   * translucent white track, pale labels, and the chosen segment in white.
   */
  tone?: 'default' | 'inverse'
  className?: string
}
