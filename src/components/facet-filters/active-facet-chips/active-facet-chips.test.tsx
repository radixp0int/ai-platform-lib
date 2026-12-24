import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ActiveFacetChips } from './active-facet-chips'
import type { ActiveFacetChipsProps } from './types'
const props = (): ActiveFacetChipsProps => ({
  groups: [
    {
      key: 'teams',
      label: 'Teams',
      values: [
        { value: 'a', label: 'Shared' },
        { value: 'b', label: 'Beta' },
        { value: 'c', label: 'Gamma' },
        { value: 'd', label: 'Delta' },
      ],
    },
    { key: 'categories', label: 'Categories', values: [{ value: 'same', label: 'Shared' }] },
  ],
  selection: { teams: ['a', 'b', 'c', 'd'], categories: ['same'] },
  queries: [{ groupKey: 'unknown', query: 'open', count: 1200 }],
  customFacets: [{ id: 'custom', type: 'Supplier', value: 'Acme' }],
  onRemoveValue: vi.fn(),
  onClearGroup: vi.fn(),
  onClearAll: vi.fn(),
  title: 'Active',
  clearAllLabel: 'Clear all',
  emptyHint: 'No filters',
})
describe('ActiveFacetChips', () => {
  it('expands and collapses a bounded group preview and clears the complete selection', () => {
    const p = props()
    render(<ActiveFacetChips {...p} previewLimit={2} />)
    const group = screen.getByRole('button', { name: 'Teams · 4 of 4' })
    fireEvent.click(group)
    expect(
      screen.getByText(
        'First 2 selected values shown. Review or search Teams below to change other selections.',
      ),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove the Teams Shared filter' }))
    expect(p.onRemoveValue).toHaveBeenCalledWith('teams', 'a')
    fireEvent.click(group)
    expect(
      screen.queryByRole('button', { name: 'Remove the Teams Shared filter' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear Teams filters' }))
    expect(p.onClearGroup).toHaveBeenCalledWith('teams')
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(p.onClearAll).toHaveBeenCalledOnce()
  })
  it('budgets overflow, removes custom and predicate chips, and falls back to unknown value IDs', () => {
    const p = props(),
      onRemoveQuery = vi.fn(),
      onRemoveCustom = vi.fn()
    const { rerender } = render(
      <ActiveFacetChips
        {...p}
        maxChips={1}
        expandedLimit={3}
        onRemoveQuery={onRemoveQuery}
        onRemoveCustomFacet={onRemoveCustom}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: '+3 more' }))
    expect(
      screen.getByText('More filters are active. Review their groups below.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove the open search filter' }))
    expect(onRemoveQuery).toHaveBeenCalledWith(p.queries[0])
    rerender(
      <ActiveFacetChips
        {...p}
        selection={{ teams: ['missing'] }}
        expandedLimit={10}
        onRemoveQuery={onRemoveQuery}
        onRemoveCustomFacet={onRemoveCustom}
      />,
    )
    expect(screen.getByText('missing')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove the Supplier Acme filter' }))
    expect(onRemoveCustom).toHaveBeenCalledWith('custom')
  })
  it('renders an empty hint without actions or a title', () => {
    const p = props()
    render(<ActiveFacetChips {...p} selection={{}} queries={[]} customFacets={[]} maxChips={3} />)
    expect(screen.getByText('No filters')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
