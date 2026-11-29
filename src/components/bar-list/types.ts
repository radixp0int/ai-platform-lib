export type BarRow = {
  name: string
  value: number
  /** Drawn in the neutral line colour: "Everything else", "Something else". */
  rest?: boolean
}

export type BarListProps = {
  /** Names the list. */
  label: string
  rows: readonly BarRow[]
  /** A value as it is written beside its bar. Defaults to `en-US` digits. */
  format?: (value: number) => string
  /** The pressed row, by name, when rows can be picked. */
  selected?: string | null
  /** Makes each row a toggle button, say to filter what is below. */
  onSelect?: (name: string) => void
  /** The names' column width. Default `150px`. */
  nameWidth?: string
}
