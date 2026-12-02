import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageColumn } from './page-column'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
function scroller(width = 432, height = 450) {
  const el = document.createElement('div')
  Object.defineProperties(el, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
  return el
}

describe('PageColumn', () => {
  it('draws visible sheets and overscan, reports the middle page, and preserves the reading position on zoom', () => {
    const el = scroller(),
      onPageChange = vi.fn()
    const props = {
      scroller: el,
      pages: 10,
      ratio: 1,
      pending: <p>Measuring</p>,
      onPageChange,
      children: (page: number, width: number) => <p>{`Page ${page} at ${width}`}</p>,
    }
    const { rerender } = render(<PageColumn {...props} zoom={1} />)
    expect(screen.getByText('Page 1 at 400')).toBeInTheDocument()
    expect(screen.queryByText('Page 4 at 400')).not.toBeInTheDocument()
    el.scrollTop = 3 * 416
    fireEvent.scroll(el)
    expect(onPageChange).toHaveBeenLastCalledWith(4)
    expect(screen.getByText('Page 4 at 400')).toBeInTheDocument()
    expect(screen.queryByText('Page 1 at 400')).not.toBeInTheDocument()
    fireEvent.scroll(el)
    rerender(<PageColumn {...props} zoom={2} />)
    expect(el.scrollTop).toBe(3 * 816)
    expect(screen.getByText('Page 4 at 800')).toBeInTheDocument()
    el.scrollTop = 999999
    fireEvent.scroll(el)
    expect(onPageChange).toHaveBeenLastCalledWith(10)
  })
  it('waits for width and settles resizes before measuring again', () => {
    vi.useFakeTimers()
    let resize = () => {}
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe() {}
        disconnect = disconnect
      },
    )
    const el = scroller(0),
      onPageChange = vi.fn()
    const { unmount } = render(
      <PageColumn
        scroller={el}
        pages={2}
        ratio={1}
        zoom={1}
        pending={<p>Measuring</p>}
        onPageChange={onPageChange}
      >
        {(page) => <p>Page {page}</p>}
      </PageColumn>,
    )
    expect(screen.getByText('Measuring')).toBeInTheDocument()
    Object.defineProperty(el, 'clientWidth', { value: 432 })
    act(() => {
      resize()
      resize()
      vi.advanceTimersByTime(119)
    })
    expect(screen.getByText('Measuring')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByText('Page 1')).toBeInTheDocument()
    act(() => {
      resize()
      vi.advanceTimersByTime(120)
    })
    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })
})
