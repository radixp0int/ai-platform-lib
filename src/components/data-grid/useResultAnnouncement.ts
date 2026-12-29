import { useEffect, useState } from 'react'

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

  useEffect(() => {
    setSaid('')
    if (!changed || busy) return
    const timer = setTimeout(() => setSaid(message), PAUSE)
    return () => clearTimeout(timer)
  }, [changed, filters, message, busy])

  return said
}
