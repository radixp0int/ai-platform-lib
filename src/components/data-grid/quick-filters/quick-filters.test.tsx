import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { QuickFilters } from './quick-filters'
import type { QuickFiltersProps } from './types'

describe('QuickFilters', () => {
  it('groups date, choice and boolean picks, including custom ranges and switching styles', () => {
    const toggle = vi.fn(),
      onCustom = vi.fn(),
      onSwitch = vi.fn()
    const rows: QuickFiltersProps['rows'] = [
      {
        id: 'date',
        label: 'Created',
        kind: 'date',
        custom: true,
        detail: 'Jan 1–10',
        picks: [{ id: 'today', label: 'Today', pressed: false, count: 0, toggle }],
      },
      {
        id: 'status',
        label: 'Status',
        kind: 'options',
        detail: '',
        custom: false,
        picks: [{ id: 'open', label: 'Open', pressed: true, count: 1200, toggle }],
      },
      {
        id: 'mine',
        label: 'Mine',
        kind: 'boolean',
        detail: '',
        custom: false,
        picks: [{ id: 'mine', label: 'Assigned to me', pressed: false, toggle }],
      },
      { id: 'urgent', label: 'Urgent', kind: 'boolean', detail: '', custom: false, picks: [] },
    ]
    render(
      <QuickFilters
        rows={rows}
        datesLabel="Dates"
        valuesLabel="Values"
        customLabel="Custom range"
        onlyLabel="Only"
        hint="Pick a filter"
        onCustom={onCustom}
        switchLabel="Advanced"
        onSwitch={onSwitch}
      />,
    )
    expect(screen.getByRole('button', { name: /Open.*1,200/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: /Today.*0/ }))
    expect(toggle).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: /Custom range.*Created/ }))
    expect(onCustom).toHaveBeenCalledWith('date')
    fireEvent.click(screen.getByRole('button', { name: 'Advanced' }))
    expect(onSwitch).toHaveBeenCalledOnce()
    expect(screen.getByText('Only')).toBeInTheDocument()
    expect(screen.getByText('Jan 1–10')).toBeInTheDocument()
  })
  it('omits empty sections and optional controls', () => {
    render(
      <QuickFilters
        rows={[]}
        datesLabel="Dates"
        valuesLabel="Values"
        customLabel="Custom range"
        onlyLabel="Only"
        hint="Pick a filter"
      />,
    )
    expect(screen.queryByText('Dates')).not.toBeInTheDocument()
    expect(screen.queryByText('Values')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
