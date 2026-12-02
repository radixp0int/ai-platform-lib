import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import type { VirtualizerOptions } from '@tanstack/react-virtual'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useVirtualRows } from './useVirtualRows'
import { VirtualFacetList } from './virtual-facet-list'
import type { FacetRowModel } from './facetRules'

const state = vi.hoisted(() => ({
  options: null as unknown as VirtualizerOptions<HTMLDivElement, Element>,
  start: 0,
  end: 2,
  scrollToIndex: vi.fn(),
  scrollToOffset: vi.fn(),
  virtualizer: null as unknown as object,
}))
vi.mock('@tanstack/react-virtual', async (importOriginal) => {
  const real = await importOriginal<typeof import('@tanstack/react-virtual')>()
  state.virtualizer = {
    get range() {
      return { startIndex: state.start, endIndex: state.end }
    },
    getVirtualItems: () => {
      const count = state.options.count
      return state.options.rangeExtractor!({
        startIndex: state.start,
        endIndex: Math.min(state.end, count - 1),
        count,
        overscan: 0,
      }).map((index) => ({
        index,
        key: state.options.getItemKey?.(index) ?? index,
        start: index * 32,
        size: 32,
        end: (index + 1) * 32,
        lane: 0,
      }))
    },
    getTotalSize: () => state.options.count * 32,
    scrollToIndex: state.scrollToIndex,
    scrollToOffset: state.scrollToOffset,
  }
  return {
    ...real,
    useVirtualizer: (options: typeof state.options) => {
      state.options = options
      return state.virtualizer
    },
  }
})
beforeEach(() => {
  state.start = 0
  state.end = 2
  state.scrollToIndex.mockClear()
  state.scrollToOffset.mockClear()
})

describe('useVirtualRows', () => {
  it('retains a focused row, reports padding and resets scroll when the query changes', () => {
    const { result, rerender } = renderHook(
      ({ retainedIndex, resetKey }) =>
        useVirtualRows({ count: 20, rowHeight: 32, height: 96, retainedIndex, resetKey }),
      { initialProps: { retainedIndex: 10, resetKey: 'a' } },
    )
    expect(result.current.items.map((i) => i.index)).toEqual([0, 1, 2, 10])
    expect(result.current.end).toBe(11)
    expect(result.current.padBottom).toBe(9 * 32)
    expect(state.options.estimateSize(0)).toBe(32)
    expect(state.options.getScrollElement()).toBeNull()
    rerender({ retainedIndex: -1, resetKey: 'b' })
    expect(result.current.items.map((i) => i.index)).toEqual([0, 1, 2])
    expect(state.scrollToOffset).toHaveBeenCalledTimes(2)
    result.current.onScroll()
  })
  it('requests more once per count near the end, waits when disabled and resets for a new search', () => {
    const onNearEnd = vi.fn()
    state.end = 9
    const { rerender } = renderHook(
      ({ count, enabled, resetKey }) =>
        useVirtualRows({ count, enabled, resetKey, rowHeight: 32, height: 96, onNearEnd }),
      { initialProps: { count: 10, enabled: false, resetKey: 'a' } },
    )
    expect(onNearEnd).not.toHaveBeenCalled()
    rerender({ count: 10, enabled: true, resetKey: 'a' })
    expect(onNearEnd).toHaveBeenCalledOnce()
    rerender({ count: 10, enabled: true, resetKey: 'a' })
    expect(onNearEnd).toHaveBeenCalledOnce()
    rerender({ count: 11, enabled: true, resetKey: 'a' })
    expect(onNearEnd).toHaveBeenCalledTimes(2)
    rerender({ count: 11, enabled: true, resetKey: 'b' })
    expect(onNearEnd).toHaveBeenCalledTimes(3)
    rerender({ count: 0, enabled: true, resetKey: 'c' })
    expect(onNearEnd).toHaveBeenCalledTimes(3)
  })
})

describe('VirtualFacetList', () => {
  const rows: FacetRowModel[] = Array.from({ length: 12 }, (_, i) => ({
    value: `v${i}`,
    label: `Value ${i}`,
    count: 2,
    checked: i === 0,
    selected: i === 0,
    available: i !== 1,
    pinned: false,
  }))
  it('keeps keyboard focus across unmounted rows, skips unavailable options and toggles the focused value', () => {
    const onToggle = vi.fn()
    render(
      <VirtualFacetList
        rows={rows}
        label="Accounts"
        height={96}
        refreshing={false}
        resetKey="a"
        onToggle={onToggle}
      />,
    )
    const first = screen.getByRole('checkbox', { name: /^Value 0/ })
    act(() => first.focus())
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(screen.getByRole('checkbox', { name: /^Value 2/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('checkbox', { name: /^Value 11/ })).toHaveFocus()
    expect(state.scrollToIndex).toHaveBeenLastCalledWith(11, { align: 'auto' })
    fireEvent.click(document.activeElement!)
    expect(onToggle).toHaveBeenCalledWith('v11')
    fireEvent.keyDown(document.activeElement!, { key: 'PageUp' })
    expect(screen.getByRole('checkbox', { name: /^Value 8/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' })
    expect(screen.getByRole('checkbox', { name: /^Value 11/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Home' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'ArrowUp' })
    expect(first).toHaveFocus()
    fireEvent.keyDown(first, { key: 'Tab' })
    fireEvent.blur(first, { relatedTarget: document.body })
  })
  it('moves its tab stop into the visible range and recovers when a focused row disappears', () => {
    const onToggle = vi.fn()
    state.start = 5
    state.end = 7
    const { rerender } = render(
      <VirtualFacetList
        rows={rows}
        label="Accounts"
        regionLabel="Available accounts"
        height={96}
        refreshing
        resetKey="a"
        onToggle={onToggle}
      />,
    )
    const visible = screen.getByRole('checkbox', { name: /^Value 5/ })
    expect(visible).toHaveAttribute('tabindex', '0')
    act(() => visible.focus())
    const changed = rows.map((row, i) => ({ ...row, available: i === 6 }))
    rerender(
      <VirtualFacetList
        rows={changed}
        label="Accounts"
        height={96}
        refreshing={false}
        resetKey="b"
        onToggle={onToggle}
      />,
    )
    expect(screen.getByRole('checkbox', { name: /^Value 6/ })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'End' })
    expect(screen.getByRole('checkbox', { name: /^Value 6/ })).toHaveFocus()
    fireEvent.keyDown(screen.getByRole('group'), { key: 'Home' })
  })
})
