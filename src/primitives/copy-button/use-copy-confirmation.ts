import { useState } from 'react'
import { useTimer } from '../../hooks/useTimer'

/**
 * Writes to the clipboard and holds `copied` for `holdMs`. The timer is cleared
 * on unmount: a message can leave the transcript inside the 1.5 seconds.
 */
export function useCopyConfirmation(holdMs: number) {
  const [copied, setCopied] = useState(false)
  const timer = useTimer()

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text)
    setCopied(true)
    timer.start(() => setCopied(false), holdMs)
  }

  return { copied, copy }
}
