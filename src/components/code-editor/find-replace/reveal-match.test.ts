import { afterEach, describe, expect, it } from 'vitest'
import { revealMatch } from './reveal-match'

afterEach(() => {
  document.body.innerHTML = ''
})

type Box = { left: number; top: number; right: number; bottom: number }

/** jsdom lays nothing out, so the boxes are the ones the test says. */
function rect({ left, top, right, bottom }: Box): DOMRect {
  return {
    left,
    top,
    right,
    bottom,
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  } as DOMRect
}

function scroller(view: Box, scroll: { width: number; height: number }) {
  const el = document.createElement('div')
  el.style.overflowX = 'auto'
  el.style.overflowY = 'auto'
  el.getBoundingClientRect = () => rect(view)
  Object.defineProperty(el, 'clientWidth', { value: view.right - view.left })
  Object.defineProperty(el, 'clientHeight', { value: view.bottom - view.top })
  Object.defineProperty(el, 'scrollWidth', { value: scroll.width })
  Object.defineProperty(el, 'scrollHeight', { value: scroll.height })
  return el
}

function markIn(parent: HTMLElement, box: Box) {
  const mark = document.createElement('mark')
  mark.dataset.currentSearch = 'true'
  mark.getBoundingClientRect = () => rect(box)
  parent.append(mark)
  return mark
}

describe('revealMatch', () => {
  it('scrolls the editor just far enough to show a match below it', () => {
    const root = scroller({ left: 0, top: 0, right: 200, bottom: 100 }, { width: 200, height: 900 })
    document.body.append(root)
    markIn(root, { left: 10, top: 340, right: 50, bottom: 360 })
    revealMatch(root)
    expect(root.scrollTop).toBe(260)
    expect(root.scrollLeft).toBe(0)
  })

  it('scrolls up, and sideways, to a match that is behind the edge', () => {
    const root = scroller(
      { left: 100, top: 100, right: 300, bottom: 200 },
      { width: 900, height: 900 },
    )
    root.scrollTop = 400
    root.scrollLeft = 400
    document.body.append(root)
    markIn(root, { left: 20, top: 40, right: 60, bottom: 60 })
    revealMatch(root)
    expect(root.scrollTop).toBe(340)
    expect(root.scrollLeft).toBe(320)
  })

  it('leaves a match that is already in view where it is', () => {
    const root = scroller({ left: 0, top: 0, right: 200, bottom: 100 }, { width: 200, height: 900 })
    document.body.append(root)
    markIn(root, { left: 10, top: 40, right: 50, bottom: 60 })
    revealMatch(root)
    expect(root.scrollTop).toBe(0)
  })

  it('moves the scroller inside the root, and nothing outside it', () => {
    const page = scroller(
      { left: 0, top: 0, right: 800, bottom: 600 },
      { width: 800, height: 5000 },
    )
    const root = document.createElement('div')
    root.style.overflowX = 'hidden'
    root.style.overflowY = 'hidden'
    const inner = scroller(
      { left: 0, top: 700, right: 200, bottom: 800 },
      { width: 200, height: 900 },
    )
    root.append(inner)
    page.append(root)
    document.body.append(page)
    markIn(inner, { left: 10, top: 1000, right: 50, bottom: 1020 })
    revealMatch(root)
    expect(inner.scrollTop).toBe(220)
    expect(page.scrollTop).toBe(0)
  })

  it('does nothing without a current match, or without a root', () => {
    const root = scroller({ left: 0, top: 0, right: 200, bottom: 100 }, { width: 200, height: 900 })
    document.body.append(root)
    expect(() => revealMatch(root)).not.toThrow()
    expect(() => revealMatch(null)).not.toThrow()
    expect(root.scrollTop).toBe(0)
  })
})
