import { useEffect } from 'react'
import type { StorageLike } from './safeStorage'
import { STORAGE_PREFIX } from './storage-prefix'
import { useStoredChoice } from './useStoredChoice'

/** How much of the window a page's content uses. The menu is the same in both. */
export type ContentWidth = 'standard' | 'wide'

/** The content width choices with their labels and hints, for a picker. */
export const CONTENT_WIDTHS: { value: ContentWidth; label: string; hint: string }[] = [
  {
    value: 'standard',
    label: 'Standard',
    hint: 'Margins at the sides. Chat reads in a centred column.',
  },
  { value: 'wide', label: 'Wide', hint: 'Small margins. Tables and chat use the room.' },
]

/** Where the choice is kept. brand/head.html reads the same key before first paint. */
export const CONTENT_WIDTH_KEY = `${STORAGE_PREFIX}-content-width`

export type UseContentWidthOptions = {
  /** Where the choice persists. Pass `CONTENT_WIDTH_KEY`, or a key of your own
   *  and the same one in the head script. Null keeps it for this session. */
  storageKey: string | null
  storage?: StorageLike
  /** Default true. False leaves `data-content-width` to the host. */
  applyToDocument?: boolean
}

export type ContentWidthValue = {
  width: ContentWidth
  setWidth: (width: ContentWidth) => void
}

/**
 * The content width as a persisted choice, applied as `data-content-width="wide"`
 * on `<html>`. Every column in the library answers to that one attribute through
 * the `wide:` variant (brand/tokens.css), so nothing has to be passed down.
 *
 * Call it once, where the app's other settings live.
 */
export function useContentWidth({
  storageKey,
  storage,
  applyToDocument = true,
}: UseContentWidthOptions): ContentWidthValue {
  const [width, setWidth] = useStoredChoice<ContentWidth>({
    options: CONTENT_WIDTHS.map(({ value }) => ({ id: value })),
    fallback: 'standard',
    storageKey,
    storage,
  })

  useEffect(() => {
    if (!applyToDocument) return
    const root = document.documentElement
    if (width === 'wide') root.setAttribute('data-content-width', 'wide')
    else root.removeAttribute('data-content-width')
  }, [width, applyToDocument])

  return { width, setWidth }
}
