import type { FacetFiltersLabels } from '../types'

export type LoadControlsProps = {
  className?: string
  /** Values that exist but have not been fetched. Nothing renders at zero. */
  remaining: number
  /**
   * What one "more" actually fetches — the host's page size. The label is a
   * promise, so it has to come from whoever keeps it.
   */
  pageSize?: number
  /** Given, there is a button for one more page. */
  onLoadMore?: () => void
  /** Given, there is a button for everything left. */
  onLoadAll?: () => void
  /** The line saying how many are not loaded. Defaults to `true`. */
  showHint?: boolean
  /** Optional host estimate. The library cannot know an endpoint's payload cost. */
  loadAllWarning?: (remaining: number) => string | null
  /** Wording. Any left out keeps the library's. */
  labels?: Partial<Pick<FacetFiltersLabels, 'loadMore' | 'loadAll' | 'loadHint'>>
}
