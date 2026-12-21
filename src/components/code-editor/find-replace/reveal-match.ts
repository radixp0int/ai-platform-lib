/** Move `box` just far enough along one axis to bring `[from, to]` into `[start, end]`. */
function nudge(from: number, to: number, start: number, end: number): number {
  if (from < start) return from - start
  if (to > end) return Math.min(to - end, from - start)
  return 0
}

/**
 * Scrolls the find match marked `data-current-search` into view — inside `root`
 * and no further.
 *
 * `scrollIntoView` on the mark would also scroll every ancestor of the editor,
 * the page included. With several editors on a page, finding in one would drag
 * the page to wherever that editor sits. This walks the mark's ancestors up to
 * `root` and moves only the ones that scroll, the least distance that works.
 */
export function revealMatch(root: HTMLElement | null) {
  const mark = root?.querySelector<HTMLElement>('[data-current-search="true"]')
  if (!root || !mark) return
  for (let el = mark.parentElement; el; el = el === root ? null : el.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(el)
    const x = /auto|scroll/.test(overflowX) && el.scrollWidth > el.clientWidth
    const y = /auto|scroll/.test(overflowY) && el.scrollHeight > el.clientHeight
    if (!x && !y) continue
    // Measured again for each scroller: moving an inner one moves the mark.
    const box = mark.getBoundingClientRect()
    const view = el.getBoundingClientRect()
    if (x) el.scrollLeft += nudge(box.left, box.right, view.left, view.right)
    if (y) el.scrollTop += nudge(box.top, box.bottom, view.top, view.bottom)
  }
}
