import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FacetGroupSection } from './facet-group'
import type { FacetGroupSectionProps } from './types'
const base = (): FacetGroupSectionProps => ({
  group: {
    key: 'teams',
    label: 'Teams',
    searchable: true,
    values: [
      { value: 'a', label: 'Alpha', count: 3 },
      { value: 'b', label: 'Beta', count: 2 },
      { value: 'c', label: 'Closed', count: 0 },
    ],
  },
  selected: [],
  refreshing: false,
  globalQuery: '',
  selectAllCap: 500,
  onToggleValue: vi.fn(),
  onSetGroup: vi.fn(),
  defaultOpen: true,
})
afterEach(() => vi.useRealTimers())
describe('FacetGroupSection', () => {
  it('selects available options in bulk, preserves other selections and clears an all-selected group', () => {
    const p = base(),
      onBulkAdd = vi.fn()
    const { rerender } = render(
      <FacetGroupSection {...p} selected={['outside']} onBulkAdd={onBulkAdd} />,
    )
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all 2 available in Teams' }))
    expect(p.onSetGroup).toHaveBeenLastCalledWith('teams', ['outside', 'a', 'b'])
    expect(onBulkAdd).toHaveBeenCalledWith('teams', ['a', 'b'])
    fireEvent.click(screen.getByRole('checkbox', { name: /^Alpha/ }))
    expect(p.onToggleValue).toHaveBeenCalledWith('teams', 'a')
    rerender(<FacetGroupSection {...p} selected={['a', 'b']} />)
    expect(screen.getByText(/All 2 selected/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Clear all Teams filters' }))
    expect(p.onSetGroup).toHaveBeenLastCalledWith('teams', [])
    fireEvent.click(screen.getByRole('button', { name: 'Clear Teams filters' }))
    expect(p.onSetGroup).toHaveBeenLastCalledWith('teams', [])
  })
  it('expands list previews and hides unavailable options without dropping selected zero-count values', () => {
    const p = base()
    const { rerender } = render(<FacetGroupSection {...p} layout={{ listPreview: 1 }} />)
    expect(screen.queryByRole('checkbox', { name: /^Beta/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show 2 more' }))
    expect(screen.getByRole('checkbox', { name: /^Beta/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hide unavailable' }))
    expect(screen.queryByRole('checkbox', { name: /^Closed/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show 1 unavailable' }))
    expect(screen.getByRole('checkbox', { name: /^Closed/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: /Teams.*3/ }))
    expect(screen.queryByRole('checkbox', { name: /^Alpha/ })).not.toBeInTheDocument()
    rerender(<FacetGroupSection {...p} globalQuery="Alpha" />)
    expect(screen.getByRole('checkbox', { name: /^Alpha/ })).toBeInTheDocument()
  })
  it('offers a predicate for searches over the cap and stops offering an already active predicate', () => {
    const p = base(),
      onAddQuery = vi.fn()
    const { rerender } = render(
      <FacetGroupSection {...p} selectAllCap={1} onAddQuery={onAddQuery} />,
    )
    fireEvent.change(screen.getByRole('textbox', { name: 'Filter Teams options' }), {
      target: { value: 'a' },
    })
    expect(screen.getByText('2 matches')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter by this search instead' }))
    expect(onAddQuery).toHaveBeenCalledWith({ groupKey: 'teams', query: 'a', count: 2 })
    expect(screen.getByRole('textbox')).toHaveValue('')
    rerender(<FacetGroupSection {...p} selectAllCap={1} globalQuery="a" activeQueries={['a']} />)
    expect(screen.queryByText('2 matches')).not.toBeInTheDocument()
    rerender(<FacetGroupSection {...p} selectAllCap={1} globalQuery="a" />)
    expect(screen.getByText('Narrow your search to select individual matches.')).toBeInTheDocument()
  })
  it('selects all loaded search matches and reports only additions', () => {
    const p = base(),
      onBulkAdd = vi.fn()
    const { rerender } = render(
      <FacetGroupSection {...p} globalQuery="a" selected={['outside']} onBulkAdd={onBulkAdd} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select all 2' }))
    expect(p.onSetGroup).toHaveBeenCalledWith('teams', ['outside', 'a', 'b'])
    expect(onBulkAdd).toHaveBeenCalledWith('teams', ['a', 'b'])
    rerender(
      <FacetGroupSection {...p} globalQuery="Alpha" selected={['a']} onBulkAdd={onBulkAdd} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select all 1' }))
    expect(onBulkAdd).toHaveBeenCalledOnce()
  })
  it('debounces remote search, trusts server matches and offers explicit page loading', () => {
    vi.useFakeTimers()
    const p = base(),
      onSearchGroup = vi.fn(),
      onLoadMore = vi.fn(),
      onLoadAll = vi.fn()
    render(
      <FacetGroupSection
        {...p}
        group={{
          ...p.group,
          mode: 'lookup',
          cardinality: 200,
          matchCount: 100,
          loaded: 3,
          hasMore: true,
        }}
        onSearchGroup={onSearchGroup}
        onLoadMore={onLoadMore}
        onLoadAll={onLoadAll}
        pageSize={10}
        searchDebounceMs={100}
      />,
    )
    expect(onSearchGroup).toHaveBeenCalledWith('teams', '')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'remote-only' } })
    act(() => vi.advanceTimersByTime(99))
    expect(onSearchGroup).toHaveBeenCalledOnce()
    act(() => vi.advanceTimersByTime(1))
    expect(onSearchGroup).toHaveBeenLastCalledWith('teams', 'remote-only')
    expect(screen.getByRole('checkbox', { name: /^Alpha/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Load 10 more' }))
    expect(onLoadMore).toHaveBeenCalledWith('teams')
    fireEvent.click(screen.getByRole('button', { name: 'Load all 97' }))
    expect(onLoadAll).toHaveBeenCalledWith('teams')
  })
  it('distinguishes empty, loading and unmatched results, and lookup selection counts', () => {
    const p = base(),
      group = { ...p.group, mode: 'lookup' as const, cardinality: 1000, values: [] }
    const { rerender } = render(<FacetGroupSection {...p} group={group} />)
    expect(screen.getByText('Type to search this group.')).toBeInTheDocument()
    rerender(<FacetGroupSection {...p} group={{ ...group, loading: true }} />)
    expect(screen.getByText('Searching…')).toBeInTheDocument()
    rerender(<FacetGroupSection {...p} group={group} globalQuery="none" selected={['picked']} />)
    expect(screen.getByText('Nothing here matches that.')).toBeInTheDocument()
    expect(screen.getByText('1 picked')).toBeInTheDocument()
  })
})
