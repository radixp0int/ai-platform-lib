import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Column } from '../data-table'
import { toast } from '../../primitives/toast'
import { DataGrid } from './data-grid'
import { termMatches } from './filterModel'
import type { DataGridProps, DataGridQuery, FilterTerm } from './types'

type Row = { id: string; name: string; contact: string }

const ROWS: Row[] = [
  { id: 'a', name: 'Bayshore Foods', contact: 'Marcus Webb' },
  { id: 'b', name: 'Crestview Builders', contact: 'Sarah Johnson' },
  { id: 'c', name: 'Prosperity Labs', contact: 'Michael Smith' },
]
const COLUMNS: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name },
  { id: 'contact', header: 'Contact', cell: (r) => r.contact },
]
const TERM_FIELDS = [{ key: 'name', label: 'Name', glyph: 'Aa', param: 'name__icontains' }]

/** A host that filters in memory, the way the stories do. */
function Host(props: Partial<DataGridProps<Row>> & { rows?: Row[] }) {
  const [terms, setTerms] = useState<FilterTerm[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const source = props.rows ?? ROWS
  const rows = source.filter((r) => terms.every((t) => termMatches(t, r.name)))
  return (
    <DataGrid
      searchLabel="Search tenants"
      caption="Tenants"
      columns={COLUMNS}
      rowId={(r) => r.id}
      rowLabel={(r) => r.name}
      terms={terms}
      onTermsChange={setTerms}
      termFields={TERM_FIELDS}
      selectedIds={selected}
      onSelectionChange={setSelected}
      {...props}
      rows={rows}
    />
  )
}

describe('DataGrid', () => {
  it('keeps the floating filters open while choosing a portalled option', async () => {
    const onChange = vi.fn()
    render(
      <Host
        defaultOpen
        fields={[
          {
            id: 'status',
            label: 'Status',
            type: 'options',
            multiple: false,
            value: [],
            onValueChange: onChange,
            options: [{ value: 'open', label: 'Open' }],
          },
        ]}
      />,
    )
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }))
    await userEvent.click(screen.getByRole('option', { name: 'Open' }))
    expect(onChange).toHaveBeenCalledWith(['open'])
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveAttribute('aria-expanded', 'true')
  })
  it('keeps floating filters open while choosing a calendar date', async () => {
    // jsdom does not load the popup's pointer-events Tailwind class.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onChange = vi.fn()
    render(
      <Host
        defaultOpen
        fields={[
          {
            id: 'created',
            label: 'Created',
            type: 'date',
            value: '2026-03-15',
            onValueChange: onChange,
          },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Open calendar' }))
    await user.click(await screen.findByRole('gridcell', { name: /March 20th, 2026/ }))
    expect(onChange).toHaveBeenCalledWith('2026-03-20')
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('typing offers a value from the data first, and Enter makes it an exact chip', async () => {
    const user = userEvent.setup()
    render(<Host />)
    const box = screen.getByRole('combobox', { name: 'Search tenants' })
    await user.type(box, 'bay')
    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveTextContent('Bayshore Foods')
    expect(options[0]).toHaveTextContent('in Name')
    await user.keyboard('{Enter}')
    expect(screen.getByTitle('name is Bayshore Foods')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2)
  })

  it('maxSelections={1} draws radios, and a new pick replaces the old', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(
      <DataGrid
        searchLabel="Search"
        caption="Tenants"
        columns={COLUMNS}
        rows={ROWS}
        rowId={(r) => r.id}
        rowLabel={(r) => r.name}
        selectedIds={['a']}
        onSelectionChange={onSelectionChange}
        maxSelections={1}
      />,
    )
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.getByText('Bayshore Foods selected')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Select Crestview Builders' }))
    expect(onSelectionChange).toHaveBeenLastCalledWith(['b'])
  })

  it('a limit above 1 keeps the latest picks and hides select-all', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(
      <DataGrid
        searchLabel="Search"
        caption="Tenants"
        columns={COLUMNS}
        rows={ROWS}
        rowId={(r) => r.id}
        selectedIds={['a', 'b']}
        onSelectionChange={onSelectionChange}
        maxSelections={2}
      />,
    )
    expect(screen.queryByRole('checkbox', { name: /Select all/ })).not.toBeInTheDocument()
    expect(screen.getByText('2 of 2 selected')).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Select c' }))
    expect(onSelectionChange).toHaveBeenLastCalledWith(['b', 'c'])
  })

  it('with filters on and nothing left, lists them and Clear all removes them', async () => {
    const user = userEvent.setup()
    render(<Host />)
    await user.type(screen.getByRole('combobox'), 'zebra{Enter}')
    expect(screen.getByText('Nothing matches')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }))
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4)
  })

  it('no rows and no filters is the empty state, with the host’s action', () => {
    render(<Host rows={[]} emptyAction={<button type="button">Add tenant</button>} />)
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add tenant' })).toBeInTheDocument()
  })

  it('an error is an alert with Try again, never the empty state', () => {
    const onRetry = vi.fn()
    render(<Host error onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load this list')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('one export format is a plain button that exports every match', () => {
    const onExport = vi.fn()
    render(<Host exportFormats={['csv']} onExport={onExport} />)
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(onExport).toHaveBeenCalledWith('csv', 'all')
  })

  it('draws pagination with rows per page, and hides it with no rows', () => {
    const page = {
      page: 1,
      size: 2,
      totalElements: 3,
      onPageChange: vi.fn(),
      onSizeChange: vi.fn(),
    }
    const { rerender } = render(<Host pagination={page} />)
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('1–2 of 3')
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument()
    rerender(<Host rows={[]} pagination={{ ...page, totalElements: 0 }} />)
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
  })

  it('passes actionsHeader to the table: Actions is named in the header only when asked', () => {
    const rowActions = (r: Row) => <button type="button">Open {r.name}</button>
    const { rerender } = render(<Host rowActions={rowActions} />)
    expect(
      within(screen.getByRole('columnheader', { name: 'Actions' })).getByText('Actions'),
    ).toHaveClass('sr-only')
    rerender(<Host rowActions={rowActions} actionsHeader="visible" />)
    expect(
      within(screen.getByRole('columnheader', { name: 'Actions' })).getByText('Actions'),
    ).not.toHaveClass('sr-only')
  })
})

describe('termMatches', () => {
  it('is exact for a value from the data and "contains" for typed text, ignoring case', () => {
    expect(
      termMatches(
        { id: '1', field: 'name', value: 'crestview builders', exact: true },
        'Crestview Builders',
      ),
    ).toBe(true)
    expect(
      termMatches({ id: '1', field: 'name', value: 'Crest', exact: true }, 'Crestview Builders'),
    ).toBe(false)
    expect(termMatches({ id: '1', field: 'name', value: 'crest' }, 'Crestview Builders')).toBe(true)
    expect(termMatches({ id: '1', field: null, value: 'x' }, undefined)).toBe(false)
  })
})

describe('DataGrid rowTone', () => {
  it('passes rowTone through to the table rows', () => {
    render(<Host rowTone={(r) => (r.id === 'b' ? 'danger' : undefined)} />)
    const row = screen.getByText('Sarah Johnson').closest('tr')!
    expect(row).toHaveAttribute('data-tone', 'danger')
    expect(screen.getByText('Marcus Webb').closest('tr')).not.toHaveAttribute('data-tone')
  })
})

describe('DataGrid loading', () => {
  const lines = (container: HTMLElement) => container.querySelectorAll('[data-loading-line]')

  it('keeps the rows it has while it refreshes, and runs the two lines', () => {
    const { container } = render(<Host loading />)
    for (const row of ROWS) expect(screen.getByText(row.name)).toBeInTheDocument()
    expect(lines(container)).toHaveLength(2)
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
  })

  it('draws placeholders on a first load: no rows and no lines', () => {
    const { container } = render(<Host rows={[]} loading skeletonRows={3} />)
    expect(lines(container)).toHaveLength(0)
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    // The header and three placeholder rows.
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(1 + 3)
  })

  it('does not say nothing matches while the answer is still on its way', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Host />)
    await user.type(screen.getByRole('combobox'), 'zebra{Enter}')
    expect(screen.getByText('Nothing matches')).toBeInTheDocument()
    // The filter is on and no row has come back yet: that is a load, not an answer.
    rerender(<Host loading />)
    expect(screen.queryByText('Nothing matches')).not.toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
  })

  it('keeps export off while it loads, and turns it back on after', () => {
    const { rerender } = render(<Host exportFormats={['csv']} onExport={vi.fn()} loading />)
    expect(screen.getByRole('button', { name: 'Export CSV' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    rerender(<Host exportFormats={['csv']} onExport={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Export CSV' })).not.toHaveAttribute('aria-disabled')
  })
})

describe('DataGrid search shortcut', () => {
  const box = () => screen.getByRole('combobox', { name: 'Search tenants' })

  it('is ⌘K or Ctrl+K by default, and the badge says it for the platform', () => {
    render(<Host />)
    // jsdom reports no platform, which reads as Windows or Linux.
    expect(screen.getByText('Ctrl+K')).toBeInTheDocument()
    expect(box()).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K')
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(box()).toHaveFocus()
  })

  it('takes another key from searchShortcut, and draws that in the badge', () => {
    render(<Host searchShortcut="/" />)
    expect(screen.getByText('/')).toBeInTheDocument()
    expect(screen.queryByText('Ctrl+K')).not.toBeInTheDocument()
    fireEvent.keyDown(document.body, { key: '/' })
    expect(box()).toHaveFocus()
  })

  it('turns the shortcut and its badge off with false', () => {
    render(<Host searchShortcut={false} />)
    expect(screen.queryByText('Ctrl+K')).not.toBeInTheDocument()
    expect(box()).not.toHaveAttribute('aria-keyshortcuts')
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(box()).not.toHaveFocus()
  })
})

describe('DataGrid minBodyHeight="page"', () => {
  const pages = { page: 2, size: 10, totalElements: 13, onPageChange: () => {} }

  it('hands it to the table, so a short last page leaves room for the missing rows', () => {
    render(<Host minBodyHeight="page" pagination={pages} />)
    // Ten to a page with three drawn. The DOM here rewrites `calc()` into a sum.
    expect(screen.getByRole('table').style.marginBottom).toBe('calc(7px + 22.75rem)')
  })

  it('keeps the usual floor when nothing matches', () => {
    render(
      <Host
        rows={[]}
        minBodyHeight="page"
        terms={[{ id: 'none', field: null, value: 'zebra' }]}
        pagination={{ ...pages, page: 1, totalElements: 0 }}
      />,
    )
    const message = screen.getByText('Nothing matches').closest<HTMLElement>('[style]')!
    expect(message.style.minHeight).toBe('22rem')
  })
})

describe('DataGrid and a screen reader', () => {
  const said = () => screen.getByRole('status')

  it('says nothing on arrival, then what each search came to', async () => {
    render(<Host />)
    expect(said()).toBeEmptyDOMElement()
    const box = screen.getByRole('combobox', { name: 'Search tenants' })
    await userEvent.type(box, 'crest{Enter}')
    await vi.waitFor(() => expect(said()).toHaveTextContent(/^1 result$/))
    await userEvent.type(box, 'zzz{Enter}')
    await vi.waitFor(() => expect(said()).toHaveTextContent('Nothing matches'))
  })

  it('waits for the rows, and counts every page', async () => {
    const term = { id: 't', field: null, value: 'a' }
    const props = {
      searchLabel: 'Search tenants',
      caption: 'Tenants',
      columns: COLUMNS,
      rowId: (r: Row) => r.id,
      onTermsChange: () => {},
    }
    const { rerender } = render(<DataGrid {...props} rows={ROWS} />)
    rerender(<DataGrid {...props} rows={ROWS} terms={[term]} loading />)
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(said()).toBeEmptyDOMElement()
    rerender(<DataGrid {...props} rows={ROWS} terms={[term]} totalCount={1284} />)
    await vi.waitFor(() => expect(said()).toHaveTextContent('1,284 results'))
  })
})

describe('DataGrid selection, focus and announcement', () => {
  const pick = (name: string) => screen.getByRole('checkbox', { name: `Select ${name}` })

  it('announces the first pick from a region that was already there', async () => {
    const { container } = render(<Host />)
    const regions = () => [...container.querySelectorAll('[aria-live]')]
    const before = regions()
    await userEvent.click(pick('Bayshore Foods'))
    const said = before.find((region) => region.textContent === '1 selected')
    expect(said).toBeDefined()
    expect(said).toBeInTheDocument()
  })

  it('Clear gives focus to select all', async () => {
    render(<Host />)
    await userEvent.click(pick('Bayshore Foods'))
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveFocus()
  })
})

describe('DataGrid header', () => {
  const query = (over: Partial<DataGridQuery> = {}): DataGridQuery => ({
    isFetching: false,
    refetch: vi.fn(() => Promise.resolve({ isError: false })),
    ...over,
  })

  it('is not drawn unless asked for, and export stays by the search box', () => {
    render(<Host exportFormats={['csv']} onExport={() => {}} />)
    expect(screen.queryByText('3 results')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Refresh' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Export CSV' })).toHaveLength(1)
  })

  it('a query gives the count, the age and Refresh', async () => {
    const q = query({ dataUpdatedAt: Date.now() - 2 * 60_000 })
    render(<Host query={q} detail="Sorted by name" />)
    expect(screen.getByText('3 results')).toBeInTheDocument()
    expect(screen.getByText('updated 2 min ago', { exact: false })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(q.refetch).toHaveBeenCalledTimes(1)
  })

  it('a title takes the first row, as a heading', () => {
    render(<Host title="All tenants" summary="3 tenants" />)
    expect(screen.getByRole('heading', { name: 'All tenants' })).toBeInTheDocument()
    expect(screen.getByText('3 tenants')).toBeInTheDocument()
  })

  it('a query that is fetching keeps the rows and says so', () => {
    render(<Host query={query({ isFetching: true })} />)
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('refreshing…', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Bayshore Foods')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute('aria-disabled', 'true')
  })

  it('only a first load that failed replaces the rows, and Try again refetches', async () => {
    const q = query({ isLoadingError: true })
    const { rerender } = render(<Host query={q} rows={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(q.refetch).toHaveBeenCalled()
    rerender(<Host query={query({ isLoadingError: false })} />)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('Try again moves focus to Refresh, which outlasts the error state', async () => {
    render(<Host query={query({ isLoadingError: true })} rows={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveFocus()
  })

  it('a failed Try again leaves the error state to say it, with no toast', async () => {
    const toasted = vi.spyOn(toast, 'error')
    const refetch = vi.fn(() => Promise.resolve({ isError: true }))
    render(<Host query={query({ isLoadingError: true, refetch })} rows={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(toasted).not.toHaveBeenCalled()
    toasted.mockRestore()
  })

  it('with rows picked, the header exports all and the bulk bar exports them', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    render(<Host summary="3 tenants" exportFormats={['csv']} onExport={onExport} />)
    await user.click(screen.getByRole('checkbox', { name: 'Select Bayshore Foods' }))
    await user.click(screen.getByRole('button', { name: 'Export all' }))
    expect(onExport).toHaveBeenLastCalledWith('csv', 'all')
    await user.click(screen.getByRole('button', { name: 'Export 1 row' }))
    expect(onExport).toHaveBeenLastCalledWith('csv', 'selected')
  })

  it('does not announce the count again after a refresh that changed nothing', async () => {
    const props = {
      searchLabel: 'Search tenants',
      caption: 'Tenants',
      columns: COLUMNS,
      rowId: (r: Row) => r.id,
      onTermsChange: () => {},
      rows: ROWS,
    }
    const terms = [{ id: 't', field: null, value: 'a' }]
    const { rerender } = render(<DataGrid {...props} />)
    const said = () => screen.getByRole('status')
    rerender(<DataGrid {...props} terms={terms} />)
    await vi.waitFor(() => expect(said()).toHaveTextContent('3 results'))
    rerender(<DataGrid {...props} terms={terms} loading />)
    rerender(<DataGrid {...props} terms={terms} />)
    await new Promise((resolve) => setTimeout(resolve, 900))
    // Still the words from before: the region never emptied to say them again.
    expect(said()).toHaveTextContent('3 results')
  })
})

describe('DataGrid header in odd states', () => {
  it('takes an invalid updatedAt for no time at all', () => {
    render(<Host summary="3 tenants" updatedAt={new Date(Number.NaN)} />)
    expect(screen.getByText('3 tenants')).toBeInTheDocument()
    expect(screen.queryByText(/updated/)).not.toBeInTheDocument()
  })

  it('takes title={false} for no title', () => {
    render(<Host title={false} summary="3 tenants" />)
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('shows loading, not an empty list, when offline before the first answer', () => {
    const query = {
      isFetching: false,
      isPending: true,
      fetchStatus: 'paused',
      refetch: () => Promise.resolve(),
    }
    render(<Host query={query} rows={[]} />)
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument()
    expect(screen.queryByText('0 results')).not.toBeInTheDocument()
  })

  it('keeps the count of a list that came back empty while it fetches again', () => {
    render(<Host rows={[]} updatedAt={Date.now()} loading />)
    expect(screen.getByText('0 results')).toBeInTheDocument()
  })
})
