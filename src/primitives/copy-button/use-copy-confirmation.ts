import { useEffect, useRef, useState } from 'react'

/**
 * Writes to the clipboard and holds `copied` for `holdMs`. The timer is cleared
 * on unmount: a message can leave the transcript inside the 1.5 seconds.
 */
export function useCopyConfirmation(holdMs: number) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text)
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), holdMs)
  }

  return { copied, copy }
}
