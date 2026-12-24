import type {
  FacetFiltersLabels,
  CustomFacet,
  FacetGroup,
  FacetQuery,
  FacetSelection,
} from '../types'

export type ActiveFacetChipsProps = {
  className?: string
  /** The facet groups, for the names behind the selected values. */
  groups: FacetGroup[]
  /** The selected values by group key. */
  selection: FacetSelection
  /** Selections kept as a search instead of a list of values. */
  queries: FacetQuery[]
  /** Filters typed by hand. */
  customFacets: CustomFacet[]
  /** Removes one selected value. */
  onRemoveValue: (groupKey: string, value: string) => void
  /** Clears everything selected in a group. */
  onClearGroup: (groupKey: string) => void
  /** Removes a query chip. */
  onRemoveQuery?: (query: FacetQuery) => void
  /** Removes a hand-typed filter by id. */
  onRemoveCustomFacet?: (id: string) => void
  /**
   * The old name of `onRemoveCustomFacet`.
   * @deprecated Renamed to `onRemoveCustomFacet`. Goes after one release.
   */
  onRemoveCustom?: (id: string) => void
  /** Clears every filter. */
  onClearAll: () => void
  /** Heading above the chips. */
  title: string
  /** Words on the clear-all button. */
  clearAllLabel: string
  /** Shown when nothing is selected. */
  emptyHint: string
  /** Chips rendered before "+N more" folds the rest away. */
  maxChips?: number
  /** A group with this many selections is summarised in one chip. */
  collapseAt?: number
  /** Values listed when a summary chip is opened. Defaults to 20. */
  previewLimit?: number
  /** The most chips drawn with all shown. Defaults to 100. */
  expandedLimit?: number
  /** Height of the scrolling chip area in pixels. */
  height?: number
  /** The clear-all button. Defaults to `true`. */
  showClearAll?: boolean
  /** Wording of the chips. Any left out keeps the library's. */
  labels?: Partial<FacetFiltersLabels>
}
