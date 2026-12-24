import type { ReactNode } from 'react'

export type BarRow = {
  name: string
  value: number
  /** Drawn in the grey of what is left over: "Everything else", "Something else". */
  rest?: boolean
}

export type BarListProps = {
  className?: string
  /** Names the list. */
  label: string
  /** The bars, in order. */
  rows: readonly BarRow[]
  /** A value as it is written beside its bar. Defaults to `en-US` digits. */
  format?: (value: number) => string
  /** The pressed row, by name, when rows can be picked. */
  selected?: string | null
  /** Makes each row a toggle button, say to filter what is below. */
  onSelect?: (name: string) => void
  /** The names' column width. Default `150px`. */
  nameWidth?: string
  /** Shown in the list's place when there are no rows. Default `No data to show`. */
  empty?: ReactNode
}
