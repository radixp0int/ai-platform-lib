import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { observeSize } from '../../lib/observeSize'

/** Narrower than this, a grid always folds its chips into the count. */
const FOLD_GRID_WIDTH = 840
/** Room kept for typing beside the chips, in root ems so it grows with the text size. */
const TYPING_REM = 10

/**
 * Whether the search box's chips should fold into the count on the Filters
 * button: in a narrow grid always, otherwise when they would not fit on one
 * line with room left to type.
 *
 * Folded chips stay in the page, out of sight, so their widths can still be
 * read. The answer depends on those widths and the field's, never on whether
 * they are folded now, so it cannot flip back and forth.
 */
export function useChipFold({
  gridRef,
  enabled,
  signature,
  onFold,
}: {
  gridRef: RefObject<HTMLElement | null>
  enabled: boolean
  /** Changes when the chips do. */
  signature: string
  /** Called before the chips are hidden, while focus on one can still be moved. */
  onFold: (field: HTMLElement) => void
}) {
  const [folded, setFolded] = useState(false)
  // A new `onFold` each render is no reason to measure again.
  const fold = useRef(onFold)
  useLayoutEffect(() => {
    fold.current = onFold
  })

  useLayoutEffect(() => {
    const grid = gridRef.current
    const field = grid?.querySelector<HTMLElement>('[data-omnibox-field]')
    if (!enabled || !signature || !grid || !field) {
      setFolded(false)
      return
    }
    let was: boolean | undefined
    const measure = () => {
      // Not laid out (hidden, or a test's DOM): leave the chips where they are.
      if (!grid.clientWidth) return
      const style = getComputedStyle(field)
      const gap = parseFloat(style.columnGap) || 0
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const icon = field.querySelector(':scope > svg')?.getBoundingClientRect().width ?? 0
      const suffix = field.querySelector<HTMLElement>('[data-omnibox-suffix]')?.offsetWidth ?? 0
      const room =
        field.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0) -
        icon -
        (suffix ? suffix + gap : 0) -
        TYPING_REM * rem
      let need = 0
      for (const chip of field.querySelectorAll<HTMLElement>('[data-omnibox-chip]')) {
        need += chip.offsetWidth + gap
      }
      const next = grid.clientWidth < FOLD_GRID_WIDTH || need > room
      if (next === was) return
      was = next
      if (next) fold.current(field)
      setFolded(next)
    }
    const stop = observeSize(measure, grid, field)
    // A late web font changes the chips' widths without resizing anything watched.
    let live = true
    void document.fonts?.ready.then(() => live && measure())
    return () => {
      live = false
      stop?.()
    }
  }, [gridRef, enabled, signature])

  return folded
}
