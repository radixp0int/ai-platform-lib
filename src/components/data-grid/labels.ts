import { DEFAULT_TABLE_LABELS } from '../data-table'
import type { DataGridLabels } from './types'

/** `DataGrid`'s English wording; spread it and replace what you need. */
export const DEFAULT_GRID_LABELS: DataGridLabels = {
  ...DEFAULT_TABLE_LABELS,
  filters: 'Filters',
  filterReset: 'Reset',
  filterDone: 'Done',
  matches: 'Matches',
  searchEvery: 'Search every field',
  narrowToField: 'Narrow to a field',
  dates: 'Dates',
  values: 'Filters',
  placeholder: 'Search, or pick a filter…',
  placeholderMore: 'Add another filter…',
  custom: 'Custom',
  only: 'Show only',
  quickHint: 'Type to find a value, or search',
  searchFor: 'Search for',
  contains: (field) => `${field} contains`,
  inField: (field) => `in ${field}`,
  removeFilter: (name) => `Remove ${name}`,
  export: 'Export',
  exportAs: (format) => `Export ${format}`,
  exportRows: 'Rows',
  exportSelected: 'Selected',
  exportAll: 'All matching',
  exportSelection: (n) => `Export ${n.toLocaleString()} row${n === 1 ? '' : 's'}`,
  csvHint: 'Opens in Excel or Sheets',
  jsonHint: 'For scripts and APIs',
  noMatchTitle: 'Nothing matches',
  noMatchBody: 'Remove a filter below, or clear them all.',
  clearAll: 'Clear all filters',
  resultCount: (n) => `${n.toLocaleString()} result${n === 1 ? '' : 's'}`,
  filtersApplied: 'applied',
  appliedFilters: (n) => `Applied · ${n.toLocaleString()}`,
  appliedClear: 'Clear all',
  exportEvery: 'Export all',
  refresh: 'Refresh',
  refreshing: 'Refreshing…',
  updating: 'refreshing…',
  refreshed: 'Updated',
  refreshFailed: 'Couldn’t refresh',
  updatedAgo: (ms) => {
    const minutes = Math.floor(ms / 60_000)
    if (minutes < 1) return 'updated just now'
    if (minutes < 60) return `updated ${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `updated ${hours} hr ago`
    const days = Math.floor(hours / 24)
    return `updated ${days} day${days === 1 ? '' : 's'} ago`
  },
}
