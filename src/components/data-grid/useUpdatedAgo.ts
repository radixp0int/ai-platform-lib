import { useEffect, useState } from 'react'

// Often enough for "1 min ago" to be right to within half a minute.
const TICK_MS = 30_000

/** How long ago `updatedAt` was, in milliseconds, re-read as time passes. */
export function useUpdatedAgo(updatedAt: number | undefined) {
  const [now, setNow] = useState(() => Date.now())
  const [seen, setSeen] = useState(updatedAt)
  // A new time is read against the clock now, not as of the last tick.
  if (seen !== updatedAt) {
    setSeen(updatedAt)
    setNow(Date.now())
  }
  useEffect(() => {
    if (updatedAt === undefined) return
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [updatedAt])
  return updatedAt === undefined ? undefined : Math.max(0, now - updatedAt)
}
