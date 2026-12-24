import type { FacetDensity, FacetDensitySpec } from '../facetRules'
import type { FacetFiltersLabels, FacetGroup, FacetQuery } from '../types'

export type FacetGroupSectionProps = {
  className?: string
  /** The group to draw: its key, label and values. */
  group: FacetGroup
  /** The selected values of this group. */
  selected: string[]
  /** Counts are being refetched: they blank while rows stay clickable. */
  refreshing: boolean
  /** The section-wide "find a filter" text. Opens matching groups. */
  globalQuery: string
  /** The most values select-all enumerates; past it, a query is offered. */
  selectAllCap: number
  /** Ticks or unticks one value. */
  onToggleValue: (groupKey: string, value: string) => void
  /** Bulk replace — select-all and clear both go through here. */
  onSetGroup: (groupKey: string, values: string[]) => void
  /** Reported so the section can offer Undo on a bulk select. */
  onBulkAdd?: (groupKey: string, values: string[]) => void
  /** Keeps a selection too large to list as a query. */
  onAddQuery?: (query: FacetQuery) => void
  /** Queries already promoted to chips for this group, so the offer is not repeated. */
  activeQueries?: string[]
  /** Must be referentially stable — it runs in an effect on every query change. */
  onSearchGroup?: (groupKey: string, query: string) => void
  /** Fetches one more page of values. */
  onLoadMore?: (groupKey: string) => void
  /** Fetches all the values left. */
  onLoadAll?: (groupKey: string) => void
  /** Load by button (the default) or as the list is scrolled. */
  loadMode?: 'button' | 'scroll'
  /** The host's page size, so "Load N more" names a number it honours. */
  pageSize?: number
  /** `compact` shows shorter lists, for a small panel. */
  density?: FacetDensity
  /** Whether the group starts open. Defaults to `false`. */
  defaultOpen?: boolean
  /** The control that hides values with no matches. Defaults to `true`. */
  showUnavailableToggle?: boolean
  /** Whether those values show at first. Defaults to `true`. */
  defaultShowUnavailable?: boolean
  /** Lines that explain a capped or complete selection. Defaults to `true`. */
  showSelectionHints?: boolean
  /** The select-all control. Defaults to `true`. */
  showSelectAll?: boolean
  /** The count beside each value. Defaults to `true`. */
  showCounts?: boolean
  /** The load-all button. Defaults to `true`. */
  showLoadAll?: boolean
  /** The line saying how many are not loaded. Defaults to `true`. */
  showLoadHint?: boolean
  /** A warning to show before loading the rest, or `null` for none. */
  loadAllWarning?: (remaining: number) => string | null
  /** Overrides the sizes that `density` picks. */
  layout?: Partial<FacetDensitySpec>
  /** Wait after typing before `onSearchGroup`, in milliseconds. Defaults to 150. */
  searchDebounceMs?: number
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<FacetFiltersLabels>
}
