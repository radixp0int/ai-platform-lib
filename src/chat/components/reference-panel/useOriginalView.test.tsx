import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Source } from '../../engine/types'
import type { ReferenceOriginalProps } from './types'
import { useOriginalView } from './useOriginalView'

const source = (id: number): Source => ({ id, title: `Doc ${id}`, markdown: '' })

const drawn = (p: ReferenceOriginalProps) => `file ${p.source.id} at ${p.zoom}`

/** `renderer` is the host's drawing: the default one, a given one, or `false` for none. */
function setup(
  initial = source(1),
  renderer: ((p: ReferenceOriginalProps) => unknown) | false = drawn,
) {
  const render = renderer || undefined
  let latest!: ReferenceOriginalProps
  const hook = renderHook(
    ({ s }) =>
      useOriginalView(
        s,
        render &&
          ((props) => {
            latest = props
            return render(props) as never
          }),
      ),
    { initialProps: { s: initial } },
  )
  return { ...hook, props: () => latest }
}

describe('useOriginalView', () => {
  it('draws what the host draws, at 100%, with nothing to zoom until the file opens', () => {
    const { result } = setup()
    expect(result.current.node).toBe('file 1 at 1')
    expect(result.current.zoom).toBe(1)
    expect(result.current.ready).toBe(false)
    expect(result.current.canZoomIn).toBe(false)
    expect(result.current.canZoomOut).toBe(false)
    expect(result.current.pageLabel).toBeUndefined()
  })

  it('has no node without a renderer, or when it returns nothing', () => {
    expect(setup(source(1), false).result.current.node).toBeNull()
    expect(setup(source(1), () => '').result.current.node).toBeNull()
  })

  it('is ready once the file opens, and says how long it is', () => {
    const { result, props } = setup()
    act(() => props().onLoad({ pageCount: 14 }))
    expect(result.current.ready).toBe(true)
    expect(result.current.pageLabel).toBe('Page 1 of 14')
    expect(result.current.canZoomIn).toBe(true)
    expect(result.current.canZoomOut).toBe(true)
  })

  it('is ready without a page label when the file has no pages to count', () => {
    const { result, props } = setup()
    act(() => props().onLoad({}))
    expect(result.current.ready).toBe(true)
    expect(result.current.pageLabel).toBeUndefined()
  })

  it('follows the page the file reports', () => {
    const { result, props } = setup()
    act(() => props().onLoad({ pageCount: 5 }))
    act(() => props().onPageChange(3))
    expect(result.current.pageLabel).toBe('Page 3 of 5')
  })

  it('ignores a page change before the file has opened', () => {
    const { result, props } = setup()
    act(() => props().onPageChange(3))
    expect(result.current.ready).toBe(false)
  })

  it('stands down when the file cannot be shown', () => {
    const { result, props } = setup()
    act(() => props().onLoad({ pageCount: 5 }))
    act(() => props().onError())
    expect(result.current.ready).toBe(false)
  })

  it('zooms in and out by a quarter, within 50% and 300%', () => {
    const { result, props } = setup()
    act(() => props().onLoad({}))
    act(() => result.current.zoomIn())
    expect(result.current.zoom).toBe(1.25)
    act(() => result.current.zoomOut())
    act(() => result.current.zoomOut())
    expect(result.current.zoom).toBe(0.75)
    for (let i = 0; i < 12; i++) act(() => result.current.zoomOut())
    expect(result.current.zoom).toBe(0.5)
    expect(result.current.canZoomOut).toBe(false)
    for (let i = 0; i < 20; i++) act(() => result.current.zoomIn())
    expect(result.current.zoom).toBe(3)
    expect(result.current.canZoomIn).toBe(false)
  })

  it('starts the next source without the last one’s zoom or report', () => {
    const { result, rerender, props } = setup()
    act(() => props().onLoad({ pageCount: 5 }))
    act(() => result.current.zoomIn())
    rerender({ s: source(2) })
    expect(result.current.zoom).toBe(1)
    expect(result.current.ready).toBe(false)
    expect(result.current.node).toBe('file 2 at 1')
  })

  it('ignores a page change that arrives for another source', () => {
    const { result, rerender, props } = setup()
    act(() => props().onLoad({ pageCount: 5 }))
    const stale = props().onPageChange
    rerender({ s: source(2) })
    act(() => stale(4))
    expect(result.current.ready).toBe(false)
    expect(vi.isMockFunction(stale)).toBe(false)
  })
})
