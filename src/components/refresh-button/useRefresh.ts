import { useEffect, useRef, useState } from 'react'
import { toast } from '../../primitives/toast'

/** `busy` while a refresh that was asked for is in flight, then what came of it, briefly. */
export type RefreshPhase = 'idle' | 'busy' | 'done' | 'failed'

/** How long the tick and the cross stay before the arrow comes back. */
const SHOWN_MS = { done: 2000, failed: 3000 }

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | undefined)?.then === 'function'

/** TanStack Query's `refetch` resolves when it fails, with `isError` set on what it gives back. */
const isFailedResult = (value: unknown): value is { isError: true; error?: unknown } =>
  (value as { isError?: unknown } | null | undefined)?.isError === true

/** Resolved while still fetching: another fetch took its place, as when the query key changes. */
const isSuperseded = (value: unknown) =>
  (value as { isFetching?: unknown } | null | undefined)?.isFetching === true

/**
 * Runs a host's refresh and says how it went. A refresh that returns a promise
 * is busy until it settles; it failed if the promise rejects, or resolves to
 * `{ isError: true }`. One that returns nothing has no outcome to show.
 */
export function useRefresh({
  onRefresh,
  onSuccess,
  onError,
  failedMessage,
}: {
  onRefresh?: () => unknown
  onSuccess?: () => void
  /** Replaces the error toast. */
  onError?: (error: unknown) => void
  /** The error toast's words. */
  failedMessage: string
}) {
  const [phase, setPhase] = useState<RefreshPhase>('idle')
  const pending = useRef(false)

  useEffect(() => {
    if (phase !== 'done' && phase !== 'failed') return
    const timer = setTimeout(() => setPhase('idle'), SHOWN_MS[phase])
    return () => clearTimeout(timer)
  }, [phase])

  const fail = (error: unknown) => {
    pending.current = false
    setPhase('failed')
    if (onError) onError(error)
    else toast.error(failedMessage)
  }

  const refresh = () => {
    if (!onRefresh || pending.current) return
    let result: unknown
    try {
      result = onRefresh()
    } catch (error) {
      fail(error)
      return
    }
    if (!isThenable(result)) return
    pending.current = true
    setPhase('busy')
    result.then((value) => {
      if (isFailedResult(value)) return fail(value.error)
      pending.current = false
      if (isSuperseded(value)) return setPhase('idle')
      setPhase('done')
      onSuccess?.()
    }, fail)
  }

  return { phase, refresh }
}
