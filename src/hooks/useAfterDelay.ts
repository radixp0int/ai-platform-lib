import { useEffect, useState } from 'react'

/**
 * `false` for `ms` after the component mounts, then `true`: for something that
 * should not flash in on a fast load, such as a loading state. With `0` or less
 * it is `true` from the first render.
 */
export function useAfterDelay(ms: number): boolean {
  const [ready, setReady] = useState(ms <= 0)
  useEffect(() => {
    if (ready) return
    const timer = setTimeout(() => setReady(true), ms)
    return () => clearTimeout(timer)
  }, [ms, ready])
  return ready
}
