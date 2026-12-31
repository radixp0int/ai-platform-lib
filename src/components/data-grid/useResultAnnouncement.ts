import { useEffect, useRef, useState } from 'react'

// Long enough for the region to be seen empty first, so the same words are said again.
const PAUSE = 150

/**
 * The words for a grid's live region: nothing until the filters first change,
 * then `message` after each change, once the rows are in.
 */
export function useResultAnnouncement({
  filters,
  message,
  busy,
}: {
  /** The filters in force, as one string. */
  filters: string
  message: string
  /** Loading or failed: the count is not the answer yet. */
  busy: boolean
}) {
  const [first] = useState(filters)
  const [changed, setChanged] = useState(false)
  if (!changed && filters !== first) setChanged(true)
  const [said, setSaid] = useState('')
  // What was last announced: a refresh that changes neither is not news.
  const saidFor = useRef<string>(undefined)

  useEffect(() => {
    if (!changed || busy) return
    const answer = `${filters}\u0000${message}`
    if (saidFor.current === answer) return
    setSaid('')
    const timer = setTimeout(() => {
      saidFor.current = answer
      setSaid(message)
    }, PAUSE)
    return () => clearTimeout(timer)
  }, [changed, filters, message, busy])

  return said
}
