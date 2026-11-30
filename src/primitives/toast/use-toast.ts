import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * What a `Toast` is saying, for `duration` milliseconds at a time. A new
 * message replaces the last and starts the clock again. The message is usually
 * the line itself; pass an object when the toast also needs to know what its
 * action acts on.
 */
export function useToast<Message = string>(duration = 3200) {
  const [message, setMessage] = useState<Message | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const show = useCallback(
    (next: Message) => {
      setMessage(() => next)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setMessage(null), duration)
    },
    [duration],
  )
  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    setMessage(null)
  }, [])

  return { message, show, dismiss }
}
