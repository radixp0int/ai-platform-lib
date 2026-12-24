export type AddFacetRowProps = {
  className?: string
  /** The kinds of filter that can be added. */
  types: string[]
  /** Called with the chosen kind and the typed value. */
  onAdd: (facet: { type: string; value: string }) => void
  /** A placeholder and hint for the value box, by kind. */
  describeType?: (type: string) => { placeholder?: string; hint?: string }
  /** Heading of the block. */
  title: string
  /** Words on the add button. */
  addLabel: string
  /** Accessible name of the kind picker. */
  typeLabel?: string
  /** Accessible name of the value box. */
  valueLabel?: string
  /**
   * Folds the whole block behind a single row until it is wanted. For the
   * widget panel, where about 90px of vertical is a real cost and hand entry
   * is the rarer of the two ways in.
   */
  collapsible?: boolean
}
