import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Column } from '../data-table'
import { DataGrid } from './data-grid'
import type { DataGridProps, FilterTerm } from './types'

// The test DOM lays nothing out, so the widths that decide the fold are set by hand.
const layout = { grid: 0, field: 0, chip: 0 }
const observers = new Set<() => void>()

/** Changes the widths and tells whatever is watching. */
function resize(next: Partial<typeof layout>) {
  Object.assign(layout, next)
  act(() => observers.forEach((measure) => measure()))
}

class Watched {
  private measure: () => void
  constructor(measure: () => void) {
    this.measure = measure
  }
  observe() {
    observers.add(this.measure)
  }
  unobserve() {}
  disconnect() {
    observers.delete(this.measure)
  }
}

beforeEach(() => {
  Object.assign(layout, { grid: 1400, field: 2000, chip: 200 })
  vi.stubGlobal('ResizeObserver', Watched)
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
    return this.hasAttribute('data-omnibox-field') ? layout.field : layout.grid
  })
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return this.hasAttribute('data-omnibox-chip') ? layout.chip : 0
    },
  })
})

afterEach(() => {
  observers.clear()
  vi.unstubAllGlobals()
  delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth
})

type Row = { id: string; name: string }
const ROWS: Row[] = [{ id: 'a', name: 'Bayshore Foods' }]
const COLUMNS: Column<Row>[] = [{ id: 'name', header: 'Name', cell: (r) => r.name }]
const TERMS: FilterTerm[] = [
  { id: 'one', field: null, value: 'bay' },
  { id: 'two', field: null, value: 'food' },
]

function Grid(props: Partial<DataGridProps<Row>>) {
  const [terms, setTerms] = useState(TERMS)
  return (
    <DataGrid
      searchLabel="Search tenants"
      caption="Tenants"
      columns={COLUMNS}
      rows={ROWS}
      rowId={(r) => r.id}
      terms={terms}
      onTermsChange={setTerms}
      fields={[
        {
          id: 'status',
          label: 'Status',
          type: 'options',
          value: [],
          onValueChange: () => {},
          options: [{ value: 'open', label: 'Open' }],
        },
      ]}
      {...props}
    />
  )
}

const filters = () => screen.getByRole('button', { name: /^Filters/ })
const removeButtons = () => screen.queryAllByRole('button', { name: /^Remove/ })
const appliedList = () => document.querySelector<HTMLElement>('[data-applied-filters]')
const inList = () => within(appliedList()!).getAllByRole('button', { name: /^Remove/ })

describe('DataGrid folded filters', () => {
  it('a narrow grid counts the chips on Filters and lists them in the panel', async () => {
    layout.grid = 700
    render(<Grid />)
    expect(filters()).toHaveTextContent('2')
    await userEvent.click(filters())
    expect(screen.getByText('Applied · 2')).toBeInTheDocument()
    expect(inList()).toHaveLength(2)
  })

  it('removing a listed chip keeps focus beside it, then gives it to Filters', async () => {
    layout.grid = 700
    render(<Grid />)
    await userEvent.click(filters())
    await userEvent.click(inList()[0])
    expect(inList()).toHaveLength(1)
    expect(inList()[0]).toHaveFocus()
    await userEvent.click(inList()[0])
    expect(appliedList()).not.toBeInTheDocument()
    expect(filters()).toHaveFocus()
  })

  it('Clear all empties the list and gives focus to Filters', async () => {
    layout.grid = 700
    render(<Grid />)
    await userEvent.click(filters())
    await userEvent.click(within(appliedList()!).getByRole('button', { name: 'Clear all' }))
    expect(appliedList()).not.toBeInTheDocument()
    expect(filters()).toHaveFocus()
  })

  it('a chip that cannot be seen is not deleted with Backspace', async () => {
    layout.grid = 700
    render(<Grid />)
    await userEvent.type(screen.getByRole('combobox', { name: 'Search tenants' }), '{Backspace}')
    expect(filters()).toHaveTextContent('2')
  })

  it('a chip in the box is deleted with Backspace', async () => {
    render(<Grid />)
    expect(removeButtons()).toHaveLength(2)
    await userEvent.type(screen.getByRole('combobox', { name: 'Search tenants' }), '{Backspace}')
    expect(removeButtons()).toHaveLength(1)
  })

  it('folds chips that do not fit, and holds them until the grid really changes width', async () => {
    layout.grid = 1000
    render(<Grid />)
    await userEvent.click(filters())
    expect(appliedList()).not.toBeInTheDocument()
    resize({ field: 400 })
    expect(appliedList()).toBeInTheDocument()
    // Folding frees room in the toolbar. A scrollbar's width of change must not undo it.
    resize({ field: 900, grid: 1010 })
    expect(appliedList()).toBeInTheDocument()
    resize({ grid: 1100 })
    expect(appliedList()).not.toBeInTheDocument()
  })

  it('moves focus to Filters when the chip holding it folds away, and when the list goes', async () => {
    render(<Grid />)
    act(() => removeButtons()[0].focus())
    resize({ grid: 700 })
    expect(filters()).toHaveFocus()
    await userEvent.click(filters())
    act(() => inList()[0].focus())
    resize({ grid: 1400 })
    expect(filters()).toHaveFocus()
  })

  it('Escape closes the floating panel and gives focus back to Filters', async () => {
    render(<Grid />)
    await userEvent.click(filters())
    act(() => screen.getByRole('checkbox', { name: /^Open/ }).focus())
    await userEvent.keyboard('{Escape}')
    expect(filters()).toHaveAttribute('aria-expanded', 'false')
    expect(filters()).toHaveFocus()
  })
})

describe('DataGrid age of the rows', () => {
  it.each([
    [3 * 60 * 60_000, 'updated 3 hr ago'],
    [24 * 60 * 60_000, 'updated 1 day ago'],
    [72 * 60 * 60_000, 'updated 3 days ago'],
  ])('says %i ms as "%s"', (ago, words) => {
    render(<Grid updatedAt={Date.now() - ago} />)
    expect(screen.getByText(words, { exact: false })).toBeInTheDocument()
  })

  it('moves on as time passes, and starts over with a new time', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Grid updatedAt={Date.now()} />)
    act(() => vi.advanceTimersByTime(2 * 60_000))
    expect(screen.getByText('updated 2 min ago', { exact: false })).toBeInTheDocument()
    rerender(<Grid updatedAt={Date.now()} />)
    expect(screen.getByText('updated just now', { exact: false })).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('does not export while the rows are loading', () => {
    const onExport = vi.fn()
    render(<Grid loading exportFormats={['csv']} onExport={onExport} />)
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(onExport).not.toHaveBeenCalled()
  })
})
