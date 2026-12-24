import type { ReactNode } from 'react'

export type SwitchProps = {
  /** The switch's accessible name. Rendered beside it unless `hideLabel`. */
  label: ReactNode
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean
  /** Whether the switch is on, controlled. */
  checked: boolean
  /** Called with the new state. */
  onCheckedChange?: (checked: boolean) => void
  /**
   * The old name of `onCheckedChange`.
   * @deprecated Renamed to `onCheckedChange`. Goes after one release.
   */
  onChange?: (checked: boolean) => void
  /** Secondary line under the label. */
  description?: ReactNode
  /** The switch cannot be changed. */
  disabled?: boolean
  className?: string
  id?: string
}
