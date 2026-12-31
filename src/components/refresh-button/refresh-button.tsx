import { RefreshControl } from './refresh-control'
import type { RefreshButtonProps } from './types'
import { useRefresh } from './useRefresh'

/**
 * Refresh for a list: give it the work and it shows the rest. A turning arrow
 * until the promise settles, a tick on success, a red cross and an error toast
 * on failure (mount `Toaster` once for the toast).
 *
 * `DataGrid` draws this itself from `onRefresh` or `query`. Put it here by hand
 * in a `DataTable`'s `toolbar`, or anywhere else a list can be fetched again.
 */
export function RefreshButton({
  onRefresh,
  busy = false,
  onRefreshSuccess,
  onRefreshError,
  label = 'Refresh',
  refreshingLabel = 'Refreshing…',
  refreshedLabel = 'Updated',
  failedMessage = 'Couldn’t refresh',
  size = 'lg',
  className,
}: RefreshButtonProps) {
  const { phase, refresh } = useRefresh({
    onRefresh,
    onSuccess: onRefreshSuccess,
    onError: onRefreshError,
    failedMessage,
  })
  return (
    <RefreshControl
      phase={phase}
      busy={busy}
      label={label}
      refreshingLabel={refreshingLabel}
      refreshedLabel={refreshedLabel}
      onClick={refresh}
      size={size}
      className={className}
    />
  )
}
