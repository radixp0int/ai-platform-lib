import { useEffect, useRef, useState } from 'react'

/**
 * One timeout at a time: `start` replaces the one waiting, `stop` cancels it,
 * and so does unmounting. The returned object never changes.
 */
export function useTimer() {
  const id = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [timer] = useState(() => {
    const stop = () => clearTimeout(id.current)
    const start = (run: () => void, ms: number) => {
      stop()
      id.current = setTimeout(run, ms)
    }
    return { start, stop }
  })
  useEffect(() => timer.stop, [timer])
  return timer
}
