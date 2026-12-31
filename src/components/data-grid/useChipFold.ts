import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { observeSize } from '../../lib/observeSize'

/** Narrower than this, a grid always folds its chips into the count. */
const FOLD_GRID_WIDTH = 840
/** Room kept for typing beside the chips, in root ems so it grows with the text size. */
const TYPING_REM = 10
/** A width change no bigger than this may only be a scrollbar coming or going. */
const SAME_WIDTH = 24

/**
 * Whether the search box's chips should fold into the count on the Filters
 * button: in a narrow grid always, otherwise when they would not fit on one
 * line with room left to type.
 *
 * Folding changes the row around the box (the count appears on Filters, and
 * something after the box may drop to the next line), so the folded box can be
 * wider than the one the chips did not fit. While the grid stays about as wide
 * as when they folded, they are held against that room, not the room there is
 * now, or they would unfold, not fit, and fold again without end.
 *
 * Folded chips stay in the page, out of sight, so their widths can still be read.
 */
export function useChipFold({
  gridRef,
  enabled,
  signature,
  onChange,
}: {
  gridRef: RefObject<HTMLElement | null>
  enabled: boolean
  /** Changes when the chips do. */
  signature: string
  /** Called before the chips fold or unfold, while focus on what goes can still be moved. */
  onChange: (folded: boolean, field: HTMLElement) => void
}) {
  const [folded, setFolded] = useState(false)
  /** The grid's width and the room for chips when they folded. */
  const foldedAt = useRef<{ width: number; room: number }>(undefined)
  const current = useRef(false)
  // A new `onChange` each render is no reason to measure again.
  const change = useRef(onChange)
  useLayoutEffect(() => {
    change.current = onChange
  })

  useLayoutEffect(() => {
    const grid = gridRef.current
    const field = grid?.querySelector<HTMLElement>('[data-omnibox-field]')
    const apply = (next: boolean) => {
      if (next === current.current) return
      current.current = next
      if (field) change.current(next, field)
      setFolded(next)
    }
    if (!enabled || !signature || !grid || !field) {
      foldedAt.current = undefined
      apply(false)
      return
    }
    const measure = () => {
      // Not laid out (hidden, or a test's DOM): leave the chips where they are.
      const width = grid.clientWidth
      if (!width) return
      const style = getComputedStyle(field)
      const gap = parseFloat(style.columnGap) || 0
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const icon = field.querySelector(':scope > svg')?.getBoundingClientRect().width ?? 0
      const suffix = field.querySelector<HTMLElement>('[data-omnibox-suffix]')?.offsetWidth ?? 0
      let room =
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
      const held = foldedAt.current
      if (held && Math.abs(width - held.width) <= SAME_WIDTH) room = held.room
      const next = width < FOLD_GRID_WIDTH || need > room
      if (!next) foldedAt.current = undefined
      // A narrow grid says nothing about room, so none is held.
      else if (!held || room !== held.room) {
        foldedAt.current = { width, room: width < FOLD_GRID_WIDTH ? -Infinity : room }
      }
      apply(next)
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
