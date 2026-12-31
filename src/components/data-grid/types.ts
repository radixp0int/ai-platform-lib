import type { ReactNode } from 'react'
import type { DataTableLabels, DataTableProps } from '../data-table'
import type { FilterField } from '../filter-panel'

/**
 * One typed condition, shown as a chip.
 *
 * `field` is null for a search across every field. `exact` is set when the
 * value was picked from the data ("Name is Bayshore Foods"); without it the
 * field only has to contain the value ("Name contains bay"). The host filters
 * on both, as it would hand them to an API.
 */
export type FilterTerm = {
  id: string
  field: string | null
  value: string
  exact?: boolean
}

/** A field the search box can narrow to, and find values in. */
export type FilterTermField = {
  key: string
  label: string
  /** A short glyph for the suggestion: `Aa`, `@`. */
  glyph: string
  /** The query parameter narrowing produces. Shown with the suggestion. */
  param: string
}

/** A value from the data that contains what was typed: "Bayshore Foods" in `name`. */
export type FilterMatch = {
  /** A `FilterTermField` key. */
  field: string
  value: string
}

/** A built-in format, or one of the host's own. */
export type ExportFormat = 'csv' | 'json' | { id: string; label: string; hint?: string }

/** Which rows an export covers. `all` means every row that matches, not just this page. */
export type ExportScope = 'selected' | 'all'

export type DataGridLabels = DataTableLabels & {
  filters: string
  /** Actions in the inline filter panel. */
  filterReset?: string
  filterDone?: string
  /** Heading over values from the data while typing. */
  matches: string
  searchEvery: string
  narrowToField: string
  dates: string
  values: string
  placeholder: string
  /** Placeholder once a chip is in the field. */
  placeholderMore: string
  custom: string
  /** Label for the quick pick of a yes-or-no filter, which has no label column of its own. */
  only: string
  /** The line under the quick picks. */
  quickHint: string
  searchFor: string
  contains: (field: string) => string
  /** The hint beside a value from the data: "in Name". */
  inField: (field: string) => string
  removeFilter: (name: string) => string
  export: string
  /** The button when there is one format and nothing to choose: "Export CSV". */
  exportAs: (format: string) => string
  exportRows: string
  exportSelected: string
  exportAll: string
  /** The bulk bar's export: "Export 2 rows". */
  exportSelection: (n: number) => string
  csvHint: string
  jsonHint: string
  noMatchTitle: string
  noMatchBody: string
  clearAll: string
  /** What a screen reader hears once a search or filter has settled: "12 results".
   *  With nothing found it hears `noMatchTitle`. Also the header's `summary` when none is given. */
  resultCount?: (count: number) => string
  /** Said after the count on a Filters button the chips have folded into: "Filters 5 applied". */
  filtersApplied?: string
  /** Heading over the folded filters in the panel. */
  appliedFilters?: (count: number) => string
  /** Clears the folded filters and the typed terms. */
  appliedClear?: string
  /** The header's export while rows are picked, which export from the bulk bar. */
  exportEvery?: string
  /** The Refresh button's name. */
  refresh?: string
  /** Announced while a refresh that was asked for runs. */
  refreshing?: string
  /** Under the header while a fetch runs, in place of the age. */
  updating?: string
  /** Announced when a refresh lands. */
  refreshed?: string
  /** The error toast's words. */
  refreshFailed?: string
  /** "updated 2 min ago", from how long ago in milliseconds. */
  updatedAgo?: (elapsedMs: number) => string
}

/**
 * The parts of a query result the grid reads. TanStack Query's `useQuery`
 * result has all of them, and so passes as it is.
 */
export type DataGridQuery = {
  /** Fetching, first or again: the loading lines run and the arrow turns. */
  isFetching: boolean
  /** Nothing has arrived yet. With `fetchStatus: 'paused'` (offline) the rows still show loading. */
  isPending?: boolean
  fetchStatus?: string
  /** The first load failed: there are no rows to keep, so the error state shows. */
  isLoadingError?: boolean
  /** When the rows on screen arrived; `0` before the first. */
  dataUpdatedAt?: number
  /** Fetch again. A result with `isError` set, or a rejection, is a failure. */
  refetch: () => unknown
}

export type DataGridProps<T> = Omit<DataTableProps<T>, 'toolbar' | 'labels' | 'title'> & {
  /** The search box's accessible name. Nothing draws it. */
  searchLabel: string
  /**
   * The key that jumps to the search box from anywhere on the page, and the
   * badge at its right edge. `mod+k` (the default) is ⌘K on a Mac and Ctrl+K on
   * Windows and Linux, and the badge says which. `/` is a slash on its own, as
   * many sites use; it is ignored while someone is typing in a field. Modifiers
   * can be spelled out (`ctrl+shift+f`). `false` turns the shortcut and its
   * badge off.
   */
  searchShortcut?: string | false

  /**
   * Everything that can be filtered, as data. The panel draws it, and so do the
   * chips, the quick picks and the suggestions while typing, so they can never
   * disagree about what a filter is or what it is set to.
   */
  fields?: FilterField[]
  /** Typed conditions: searches, narrowings and values picked from the data. */
  terms?: FilterTerm[]
  /** Omit and the search box only sets `fields`: no free-text search or narrowing. */
  onTermsChange?: (terms: FilterTerm[]) => void
  /** What typing can narrow to and find values in. */
  termFields?: FilterTermField[]
  /**
   * Values from the data that contain the query, for the Matches group. Defaults
   * to looking through `rows` (the page in hand). A grid paged from a server
   * passes a function that asks it, or `false` for no Matches group.
   */
  findMatches?: ((query: string) => FilterMatch[]) | false
  /** Clears the panel's fields. Wired to the panel's Reset and the no-match Clear all. */
  onReset?: () => void

  /** Draws the search box and the Filters button. Defaults to `true`. */
  showSearch?: boolean
  /** Draws the filter panel and the button that opens it. Defaults to `true`. */
  showPanel?: boolean
  /** Whether the panel is showing at first in a wide grid. The inline panel opens on demand. */
  defaultOpen?: boolean
  /** Whether it starts docked beside the table or floating over it. */
  defaultPinned?: boolean
  /** Called when the filter panel is docked or set floating. */
  onPinnedChange?: (pinned: boolean) => void
  /** Heading and accessible name of the filter panel. Defaults to "Filters". */
  panelTitle?: string

  /**
   * Formats to offer. One format is a plain button ("Export CSV"); two or more,
   * or any selection, make it a menu. Omit for no export.
   */
  exportFormats?: ExportFormat[]
  /**
   * Asked to export. The grid builds no file: the host fetches every matching
   * row (or just the selected ones) and downloads it. `toCsv`, `toJson` and
   * `downloadFile` do that for rows already in hand.
   */
  onExport?: (format: string, scope: ExportScope) => void
  /** How many rows match in all, for the export menu. Defaults to `rows.length`. */
  totalCount?: number
  /** Anything else for the right end of the search row. */
  toolbarEnd?: ReactNode

  /**
   * A query to run the grid from, such as `useQuery`'s result. It gives the
   * loading lines, the first-load error and its Try again, the Refresh button
   * and the "updated" time. Pass the rows yourself. Any of `loading`, `error`,
   * `onRetry`, `onRefresh` and `updatedAt` given as well wins over it.
   */
  query?: DataGridQuery
  /**
   * Fetch again, without a `query`. Gives the header a Refresh button. Return
   * the promise to get the tick on success and the cross on failure.
   */
  onRefresh?: () => unknown
  /** Hears of a refresh that landed. */
  onRefreshSuccess?: () => void
  /** Replaces the error toast a failed refresh raises (which needs `Toaster`). */
  onRefreshError?: (error: unknown) => void
  /** When the rows arrived, for "updated 2 min ago". */
  updatedAt?: number | Date

  /**
   * The header: given any of `title`, `summary`, `detail`, `headerEnd`,
   * `updatedAt`, `onRefresh` or `query`, the grid draws one, with Refresh and
   * Export on its right.
   *
   * `summary` is what the table holds, "12 of 15 tenants"; left out, it is the
   * `resultCount` label over `totalCount`.
   */
  summary?: ReactNode
  /** After the summary, such as "Sorted by name, A to Z". */
  detail?: ReactNode
  /** Only for a table no page heading names: on its own, or one of several on a page. */
  title?: ReactNode
  /** Anything else for the right end of the header, after Export. */
  headerEnd?: ReactNode

  /** Wording of the grid and its table. Any left out keeps the library's. */
  labels?: Partial<DataGridLabels>
}
