import type { ScopeUnit } from '../../engine/types'

/** What the picker lists: "source" and "sources", "account" and "accounts". */
export type SourceNoun = { one: string; many: string }

/** One thing a question can read: a drive, a site, an API, a folder. */
export type PickerSource = {
  id: string
  name: string
  /** A line under the name: "Shared drive". */
  kind?: string
  /** Something to know before picking it: "Not synced since Nov 23". */
  note?: { text: string; warning?: boolean }
  /** How much it holds in the picked date range. */
  count?: number
  /** Can't be picked: nothing in it yet, say. */
  disabled?: boolean
}

/** A date range the viewer can limit a question to. */
export type SourceRange = {
  value: string
  /** Words on its segment: "30 days". */
  label: string
  /** Words after the sources: "last 30 days". Left out, the label in lower case. */
  summary?: string
  /** Asks for a first and last day. */
  custom?: boolean
}

/** What the next question reads. */
export type SourceScope = {
  /** The picked sources. None picked, and no search, means all of them. */
  picked: Pick<PickerSource, 'id' | 'name'>[]
  /** A search used as one filter: every source whose name matches it. */
  search?: { query: string; count?: number }
  /** The `value` of the picked range. */
  range: string
  /** The first and last day of a custom range, as `YYYY-MM-DD`. */
  from?: string
  to?: string
}

export type SourceScopeOptions = {
  /** Defaults to sources. */
  noun?: SourceNoun
  /** Defaults to Any time, 7 days, 30 days and Custom. */
  ranges?: SourceRange[]
  /** The range that narrows nothing. Defaults to the first one. */
  defaultRange?: string
}

export type SourcePickerProps = SourceScopeOptions & {
  /** The chosen scope, controlled. */
  value: SourceScope
  /** Called with the whole next scope. */
  onValueChange?: (scope: SourceScope) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (scope: SourceScope) => void
  /**
   * The sources to list. All of them, and the picker searches them itself; or,
   * with `onSearch`, what to show now: those used lately before anything is
   * typed, the matches afterwards.
   */
  sources: PickerSource[]
  /**
   * For a list too long to hand over: the host answers searches. Called with
   * the typed words a moment after typing stops, and with `''` when the picker
   * opens.
   */
  onSearch?: (query: string) => void
  /** With `onSearch`: how many sources there are in all. */
  total?: number
  /** With `onSearch`: how many match the current search. */
  matchCount?: number
  /** With `onSearch`: an answer is on its way. */
  searching?: boolean
  /** How much the next question reads, in `unit`s. */
  count?: number
  /** What counts are of. Defaults to `items`. */
  unit?: ScopeUnit
  /**
   * How many filters are on beyond the ones this picker holds, from the app's
   * full filters. The button says so: "2 sources +1 filter".
   */
  moreFilters?: number
  /**
   * Asked for by the button that reads everything again, when the app has more
   * to clear than the picker's own scope. Left out, `onValueChange` gets an empty one.
   */
  onClear?: () => void
  /**
   * Given, the picker offers a button that opens the app's full filters, for
   * what a short list can't hold. Left out, there is no button.
   */
  onAllFilters?: () => void
  /** Words on that button. Defaults to "All filters". */
  allFiltersLabel?: string
  /** The picker cannot be opened. */
  disabled?: boolean
  className?: string
}
