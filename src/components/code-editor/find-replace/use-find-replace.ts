import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { revealMatch } from './reveal-match'

/**
 * The find and replace state `CodeEditor` and `DiffViewer` share. The host
 * owns the query, because it is what turns it into matches, and says how many
 * there are. Spread `bar` onto `FindReplaceBar` and add what only the host
 * knows: whether it can replace, and how.
 *
 * It also brings the current match into view, inside `scrollRef` and no
 * further, when someone moves to a match: a new query, Next, Previous, opening
 * the bar, a replacement. Typing in the text does not, even though that
 * rebuilds the list of matches — the view would be pulled away from the caret.
 */
export function useFindReplace({
  query,
  setQuery,
  total,
  canOpen,
  canReplace,
  scrollRef,
}: {
  query: string
  setQuery: (query: string) => void
  total: number
  /** Whether the shortcut and the button open the bar at all. */
  canOpen: boolean
  /** Whether the replace shortcut opens the replace field too. */
  canReplace: boolean
  /** The view's outer box. The mark that is the current match is looked for in it. */
  scrollRef: RefObject<HTMLElement | null>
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
  // Counts the times someone moved to a match. An effect on it runs once the
  // new current match is drawn, which is when there is a mark to scroll to.
  const [moves, setMoves] = useState(0)
  const reveal = () => setMoves((n) => n + 1)

  useEffect(() => {
    setCurrent((at) => Math.min(at, Math.max(0, total - 1)))
  }, [total])
  useEffect(() => {
    if (isOpen) (replaceOpen ? replacementInputRef : inputRef).current?.focus()
  }, [isOpen, replaceOpen])
  useEffect(() => {
    if (moves) revealMatch(scrollRef.current)
  }, [moves, scrollRef])

  const step = (delta: number) => {
    if (!total) return
    setCurrent((at) => (Math.min(at, total - 1) + delta + total) % total)
    reveal()
  }
  const open = (replace = false) => {
    if (!canOpen) return
    if (!isOpen) returnRef.current = document.activeElement as HTMLElement | null
    setIsOpen(true)
    if (replace && canReplace) setReplaceOpen(true)
    reveal()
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
    /** For a host that changed the text under the current match, as a replacement does. */
    reveal,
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
        reveal()
      },
      onReplacementChange: setReplacement,
      onToggleReplace: () => setReplaceOpen((open) => !open),
      onPrevious: () => step(-1),
      onNext: () => step(1),
      onClose: close,
    },
  }
}
