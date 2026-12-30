// A stand-in for TanStack Query's `useQuery` in the stories and tests, so the
// library needs no query library of its own. It has the parts of the result the
// grid reads, and behaves as `useQuery` does: `refetch` resolves even when the
// fetch fails, with `isError` set. In an app, pass `useQuery`'s result instead.
import { useEffect, useRef, useState } from 'react'

export function useDemoQuery({
  fails = () => false,
  delay = 900,
}: {
  /** Whether the nth refetch (from 1) fails. */
  fails?: (attempt: number) => boolean
  delay?: number
} = {}) {
  const [isFetching, setFetching] = useState(false)
  // Two minutes old on arrival, so the header has an age to show.
  const [dataUpdatedAt, setUpdatedAt] = useState(() => Date.now() - 2 * 60_000)
  const attempts = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const refetch = () =>
    new Promise<{ isError: boolean; error: Error | null }>((resolve) => {
      const failed = fails(++attempts.current)
      setFetching(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        setFetching(false)
        if (!failed) setUpdatedAt(Date.now())
        resolve({ isError: failed, error: failed ? new Error('The server did not answer') : null })
      }, delay)
    })

  return { isFetching, isLoadingError: false, dataUpdatedAt, refetch }
}
