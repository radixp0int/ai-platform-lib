import type { ButtonSize } from '../../primitives/button'

export type RefreshButtonProps = {
  /**
   * Fetch again. Return the promise to get the tick and the cross: it failed if
   * it rejects, or resolves to `{ isError: true }` as TanStack Query's
   * `refetch` does.
   */
  onRefresh: () => unknown
  /** Fetching for any reason, such as a background refetch. The arrow turns. */
  busy?: boolean
  /** Hears of a refresh that landed. */
  onRefreshSuccess?: () => void
  /** Replaces the error toast. Say the failure here: the cross is only for the eye. */
  onRefreshError?: (error: unknown) => void
  /** The button's name. Defaults to "Refresh". */
  label?: string
  /** Announced while a refresh that was asked for runs. */
  refreshingLabel?: string
  /** Announced when it lands. */
  refreshedLabel?: string
  /** The error toast's words. */
  failedMessage?: string
  /** Defaults to `lg`, a 44px square. */
  size?: ButtonSize
  className?: string
}
