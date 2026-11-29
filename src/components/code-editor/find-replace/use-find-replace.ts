import { useEffect, useRef, useState, type KeyboardEvent } from 'react'

/**
 * The find and replace state `CodeEditor` and `DiffViewer` share. The host
 * owns the query, because it is what turns it into matches, and says how many
 * there are. Spread `bar` onto `FindReplaceBar` and add what only the host
 * knows: whether it can replace, and how.
 */
export function useFindReplace({
  query,
  setQuery,
  total,
  canOpen,
  canReplace,
}: {
  query: string
  setQuery: (query: string) => void
  total: number
  /** Whether the shortcut and the button open the bar at all. */
  canOpen: boolean
  /** Whether the replace shortcut opens the replace field too. */
  canReplace: boolean
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [replaceOpen, setReplaceOpen] = useState(false)
  const [replacement, setReplacement] = useState('')
  const [current, setCurrent] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const replacementInputRef = useRef<HTMLInputElement>(null)
  const returnRef = useRef<HTMLElement | null>(null)
  // Clamped, so a shorter list never leaves the index past its end.
  const index = Math.min(current, Math.max(0, total - 1))

  useEffect(() => {
    setCurrent((at) => Math.min(at, Math.max(0, total - 1)))
  }, [total])
  useEffect(() => {
    if (isOpen) (replaceOpen ? replacementInputRef : inputRef).current?.focus()
  }, [isOpen, replaceOpen])

  const step = (delta: number) => {
    if (!total) return
    setCurrent((at) => (Math.min(at, total - 1) + delta + total) % total)
  }
  const open = (replace = false) => {
    if (!canOpen) return
    if (!isOpen) returnRef.current = document.activeElement as HTMLElement | null
    setIsOpen(true)
    if (replace && canReplace) setReplaceOpen(true)
  }
  const close = () => {
    setIsOpen(false)
    requestAnimationFrame(() => returnRef.current?.focus())
  }
  /** ⌘F finds, ⌘H replaces, Escape closes the bar. For `onKeyDownCapture`. */
  const onShortcut = (event: KeyboardEvent<HTMLElement>) => {
    const mod = event.metaKey || event.ctrlKey
    const key = event.key.toLowerCase()
    if (mod && !event.altKey && (key === 'f' || key === 'h')) {
      event.preventDefault()
      open(key === 'h')
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }
  /** A replacement that still matches the query is still a match, so move past it. */
  const passReplaced = () => {
    if (replacement.toLocaleLowerCase() === query.toLocaleLowerCase()) step(1)
  }

  return {
    isOpen,
    index,
    replacement,
    open,
    onShortcut,
    passReplaced,
    bar: {
      query,
      replacement,
      replaceOpen,
      current: index,
      total,
      inputRef,
      replacementInputRef,
      onQueryChange: (next: string) => {
        setQuery(next)
        setCurrent(0)
      },
      onReplacementChange: setReplacement,
      onToggleReplace: () => setReplaceOpen((open) => !open),
      onPrevious: () => step(-1),
      onNext: () => step(1),
      onClose: close,
    },
  }
}
