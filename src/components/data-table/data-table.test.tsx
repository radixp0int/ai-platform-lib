import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, useState, useTransition } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DataTable } from './data-table'
import { ROW_TONE_EDGE, type RowTone } from './row-tone'
import type { Column, DataTableProps, RowAction } from './types'

type ActionRow = { id: string; name: string }
const actionProps: DataTableProps<ActionRow> = {
  caption: 'Rows',
  columns: [{ id: 'name', header: 'Name', cell: (r) => r.name }],
  rows: [{ id: 'a', name: 'Bayshore Foods' }],
  rowId: (r) => r.id,
  rowActions: (r) => <button type="button">Open {r.name}</button>,
}

const wrapperOf = () => screen.getByRole('button', { name: 'Open Bayshore Foods' }).parentElement!

describe('DataTable row actions', () => {
  it('reveal on hover by default', () => {
    render(<DataTable {...actionProps} />)
    expect(wrapperOf().className).toContain('opacity-0')
  })

  it('show on every row with rowActionsVisible="always"', () => {
    render(<DataTable {...actionProps} rowActionsVisible="always" />)
    expect(wrapperOf().className).not.toContain('opacity-0')
  })
})

describe('DataTable actionsHeader', () => {
  const header = () => screen.getByRole('columnheader', { name: 'Actions' })

  it('keeps the name for screen readers only by default', () => {
    render(<DataTable {...actionProps} />)
    const name = within(header()).getByText('Actions')
    expect(name.className).toContain('sr-only')
  })

  it('"hidden" is the same as the default', () => {
    render(<DataTable {...actionProps} actionsHeader="hidden" />)
    expect(within(header()).getByText('Actions').className).toContain('sr-only')
  })

  it('"visible" draws the name, right-aligned, and it is still the column header', () => {
    render(<DataTable {...actionProps} actionsHeader="visible" />)
    const th = header()
    expect(th.tagName).toBe('TH')
    expect(th).toHaveAttribute('scope', 'col')
    expect(within(th).getByText('Actions').className).not.toContain('sr-only')
    expect(th.className).toContain('text-right')
    // One header per column: Name and Actions.
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
  })

  it('has no actions header without row actions, whichever is asked for', () => {
    render(<DataTable {...actionProps} rowActions={undefined} actionsHeader="visible" />)
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).toBeNull()
  })
})

describe('DataTable rowActions as a list', () => {
  const rows: ActionRow[] = [
    { id: 'a', name: 'Bayshore Foods' },
    { id: 'b', name: 'Crestview Builders' },
  ]
  const make = (onSelect = vi.fn()): RowAction<ActionRow>[] => [
    { id: 'view', label: 'View details', icon: <i />, onSelect },
    { id: 'edit', label: 'Edit', icon: <i />, onSelect },
    { id: 'copy', label: 'Copy ID', icon: <i />, onSelect },
    { id: 'archive', label: 'Archive', onSelect },
    {
      id: 'delete',
      label: 'Delete…',
      tone: 'danger',
      separatorBefore: true,
      disabled: (r) => r.id === 'b',
      hint: (r) => (r.id === 'b' ? 'Not this one' : undefined),
      onSelect,
    },
  ]
  const table = (extra: Partial<DataTableProps<ActionRow>> = {}) => (
    <DataTable
      {...actionProps}
      rows={rows}
      rowLabel={(r) => r.name}
      rowActions={make()}
      {...extra}
    />
  )
  const more = (name: string) => screen.getByRole('button', { name: `More actions for ${name}` })

  it('draws the first two as icon buttons and the ⋯ for the rest, by default', () => {
    render(table())
    const row = screen.getByRole('row', { name: /Bayshore Foods/ })
    expect(
      within(row)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual([
      'View details for Bayshore Foods',
      'Edit for Bayshore Foods',
      'More actions for Bayshore Foods',
    ])
    expect(within(row).getByRole('button', { name: /^View details/ })).toHaveAttribute(
      'title',
      'View details',
    )
  })

  it('showVisible says how many are buttons, and enough of them leaves no ⋯', () => {
    const { rerender } = render(table({ showVisible: 3 }))
    expect(screen.getAllByRole('button', { name: /^Copy ID for / })).toHaveLength(2)
    rerender(table({ showVisible: 5 }))
    expect(screen.queryByRole('button', { name: /^More actions/ })).toBeNull()
    rerender(table({ showVisible: 0 }))
    expect(screen.queryByRole('button', { name: /^Edit for / })).toBeNull()
    expect(more('Bayshore Foods')).toBeInTheDocument()
  })

  it('an action with no icon is a small text button', () => {
    render(table({ showVisible: 4 }))
    const row = screen.getByRole('row', { name: /Bayshore Foods/ })
    expect(
      within(row).getByRole('button', { name: 'Archive for Bayshore Foods' }),
    ).toHaveTextContent('Archive')
  })

  it('the ⋯ opens a menu of the rest, with the rule and a disabled item that says why', async () => {
    const user = userEvent.setup()
    render(table())
    await user.click(more('Crestview Builders'))
    expect(more('Crestview Builders')).toHaveAttribute('aria-expanded', 'true')
    const menu = await screen.findByRole('menu', { name: 'More actions for Crestview Builders' })
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((i) => i.textContent),
    ).toEqual(['Copy ID', 'Archive', 'Delete…Not this one'])
    expect(within(menu).getAllByRole('separator')).toHaveLength(1)
    expect(within(menu).getByRole('menuitem', { name: /Delete/ })).toBeDisabled()
  })

  it('choosing an item calls onSelect with the row, and closes the menu', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(table({ rowActions: make(onSelect) }))
    await user.click(more('Bayshore Foods'))
    await user.click(await screen.findByRole('menuitem', { name: 'Copy ID' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(rows[0])
    expect(screen.queryByRole('menu')).toBeNull()
    expect(more('Bayshore Foods')).toHaveFocus()
  })

  it('a button calls onSelect with its row', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(table({ rowActions: make(onSelect) }))
    await user.click(screen.getByRole('button', { name: 'Edit for Crestview Builders' }))
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(rows[1])
  })

  it('Escape closes the menu', async () => {
    const user = userEvent.setup()
    render(table())
    await user.click(more('Bayshore Foods'))
    await screen.findByRole('menu')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('an action hidden for a row is left out, and the next one moves up', () => {
    const list: RowAction<ActionRow>[] = [
      { id: 'a', label: 'One', icon: <i />, hidden: (r) => r.id === 'a', onSelect: vi.fn() },
      { id: 'b', label: 'Two', icon: <i />, onSelect: vi.fn() },
      { id: 'c', label: 'Three', icon: <i />, onSelect: vi.fn() },
    ]
    render(table({ rowActions: list, showVisible: 1 }))
    const first = screen.getByRole('row', { name: /Bayshore Foods/ })
    const second = screen.getByRole('row', { name: /Crestview Builders/ })
    expect(within(first).queryByRole('button', { name: /^One/ })).toBeNull()
    expect(within(first).getByRole('button', { name: /^Two/ })).toBeInTheDocument()
    expect(within(second).getByRole('button', { name: /^One/ })).toBeInTheDocument()
  })

  it('a click in the actions cell does not toggle an expandable row', async () => {
    const user = userEvent.setup()
    const onExpandedChange = vi.fn()
    render(table({ renderExpanded: () => 'Detail', expandedIds: [], onExpandedChange }))
    await user.click(screen.getByRole('button', { name: 'Edit for Bayshore Foods' }))
    await user.click(more('Bayshore Foods'))
    const menu = await screen.findByRole('menu')
    await user.click(menu.parentElement!)
    expect(onExpandedChange).not.toHaveBeenCalled()
  })

  it('sizes the column from showVisible, unless actionsWidth is given', () => {
    const { rerender } = render(table())
    const width = () => screen.getByRole('columnheader', { name: 'Actions' }).style.width
    expect(width()).toBe('124px')
    // Archive, the fourth action, is a text button: not among the first three, so it is not measured.
    rerender(table({ showVisible: 3 }))
    expect(width()).toBe('158px')
    // Among the first four it is, and its width is not known: the default applies.
    rerender(table({ showVisible: 4 }))
    expect(width()).toBe('128px')
    rerender(table({ actionsWidth: '200px' }))
    expect(width()).toBe('200px')
  })

  it('an empty list has no actions column', () => {
    render(table({ rowActions: [] }))
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).toBeNull()
  })

  it('the function form still draws whatever it returns', () => {
    render(table({ rowActions: (r) => <button type="button">Mine {r.name}</button> }))
    expect(screen.getByRole('button', { name: 'Mine Bayshore Foods' })).toBeInTheDocument()
  })

  it('the labels can be replaced', () => {
    render(
      table({
        labels: { rowAction: (action, row) => `${action} · ${row}`, moreActions: 'Weitere' },
      }),
    )
    expect(screen.getByRole('button', { name: 'Edit · Bayshore Foods' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Weitere · Bayshore Foods' })).toBeInTheDocument()
  })
})

type Row = { id: string; name: string; tone?: RowTone }

const ROWS: Row[] = [
  { id: 'a', name: 'Failed run', tone: 'danger' },
  { id: 'b', name: 'Waiting run', tone: 'warning' },
  { id: 'c', name: 'Plain run' },
]
const COLUMNS: Column<Row>[] = [{ id: 'name', header: 'Run', cell: (r) => r.name }]

const table = (props: Partial<DataTableProps<Row>> = {}) =>
  render(<DataTable caption="Runs" columns={COLUMNS} rows={ROWS} rowId={(r) => r.id} {...props} />)

/** The `<tr>` a run's name sits in. */
const rowOf = (name: string) => screen.getByText(name).closest('tr')!

describe('DataTable rowActions that go somewhere', () => {
  const rows: ActionRow[] = [
    { id: 'a', name: 'Bayshore Foods' },
    { id: 'b', name: 'Crestview Builders' },
  ]
  const onSelect = vi.fn()
  const list: RowAction<ActionRow>[] = [
    {
      id: 'review',
      label: 'Review',
      variant: 'primary',
      hidden: (r) => r.id === 'b',
      href: (r) => `#review/${r.id}`,
      onSelect,
    },
    {
      id: 'open',
      label: 'Open',
      icon: <i />,
      disabled: (r) => r.id === 'b',
      hint: (r) => (r.id === 'b' ? 'No live run' : undefined),
      href: (r) => `#open/${r.id}`,
      onSelect,
    },
    { id: 'copy', label: 'Copy ID', menuOnly: true, onSelect },
  ]
  const draw = () =>
    render(
      <DataTable
        {...actionProps}
        rows={rows}
        rowLabel={(r) => r.name}
        rowActions={list}
        showVisible={3}
      />,
    )

  it('draws a button with an href as a link, and a primary one filled in', () => {
    draw()
    const review = screen.getByRole('link', { name: 'Review for Bayshore Foods' })
    expect(review).toHaveAttribute('href', '#review/a')
    expect(review.className).toContain('bg-brand-solid')
    expect(screen.getByRole('link', { name: 'Open for Bayshore Foods' })).toHaveAttribute(
      'title',
      'Open',
    )
  })

  it('keeps a menuOnly entry in the menu, even where a hidden button leaves room', () => {
    draw()
    expect(screen.queryByRole('button', { name: /^Copy ID/ })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Review for Crestview Builders' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'More actions for Crestview Builders' }),
    ).toBeVisible()
  })

  it('says why a button is disabled, keeps it focusable, and does not act', async () => {
    onSelect.mockClear()
    draw()
    const off = screen.getByRole('button', { name: 'Open for Crestview Builders' })
    expect(off).toHaveAttribute('aria-disabled', 'true')
    expect(off).toHaveAttribute('title', 'No live run')
    expect(off).not.toBeDisabled()
    await userEvent.click(off)
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('DataTable rowTone', () => {
  it('marks each toned row with its tone and its edge', () => {
    table({ rowTone: (r) => r.tone })
    expect(rowOf('Failed run')).toHaveAttribute('data-tone', 'danger')
    expect(rowOf('Failed run').className).toContain(ROW_TONE_EDGE.danger)
    expect(rowOf('Waiting run')).toHaveAttribute('data-tone', 'warning')
    expect(rowOf('Waiting run').className).toContain(ROW_TONE_EDGE.warning)
  })

  it('leaves a row with no tone exactly as a table without rowTone draws it', () => {
    const { unmount } = table()
    const before = [...screen.getAllByRole('row')].map((r) => r.outerHTML)
    unmount()
    table({ rowTone: () => undefined })
    const after = [...screen.getAllByRole('row')].map((r) => r.outerHTML)
    expect(after).toEqual(before)
  })

  it('a plain row beside toned ones has no tone and no edge', () => {
    table({ rowTone: (r) => r.tone })
    const plain = rowOf('Plain run')
    expect(plain).not.toHaveAttribute('data-tone')
    expect(plain.className).not.toContain('shadow-')
  })

  it('a selected row keeps its tone', () => {
    table({
      rowTone: (r) => r.tone,
      selectedIds: ['b'],
      onSelectionChange: () => {},
      rowLabel: (r) => r.name,
    })
    const row = rowOf('Waiting run')
    expect(within(row).getByRole('checkbox', { name: /Waiting run/ })).toBeChecked()
    expect(row).toHaveAttribute('data-selected', 'true')
    expect(row).toHaveAttribute('data-tone', 'warning')
    expect(row.className).toContain(ROW_TONE_EDGE.warning)
  })

  it('an open toned row carries its tone down through the expanded detail', () => {
    table({
      rowTone: (r) => r.tone,
      expandedIds: ['a'],
      onExpandedChange: () => {},
      renderExpanded: (r) => <p>Detail for {r.name}</p>,
    })
    const row = rowOf('Failed run')
    expect(row.className).toContain(ROW_TONE_EDGE.danger)
    expect(row.className).not.toContain('var(--brand-solid)]')
    const panel = screen.getByText('Detail for Failed run').closest('tr')!
    expect(panel.className).toContain(ROW_TONE_EDGE.danger)
  })

  it('with a chevron toggle, only the chevron opens a row and an untoned open row has no rail', () => {
    const changed: string[][] = []
    const props: Partial<DataTableProps<Row>> = {
      expandToggle: 'button',
      expandedIds: ['c'],
      onExpandedChange: (ids) => changed.push(ids),
      renderExpanded: (r) => <p>Detail for {r.name}</p>,
      rowLabel: (r) => r.name,
    }
    table(props)
    expect(rowOf('Plain run').className).not.toContain('shadow-')
    const panel = screen.getByText('Detail for Plain run').closest('tr')!
    expect(panel.className).not.toContain('shadow-')

    fireEvent.click(rowOf('Failed run'))
    expect(changed).toEqual([])
    const chevron = screen.getByRole('button', { name: /Failed run/ })
    expect(chevron).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(chevron)
    expect(changed).toEqual([['c', 'a']])
  })

  it('an open row with no tone keeps the brand rail', () => {
    table({
      expandedIds: ['c'],
      onExpandedChange: () => {},
      renderExpanded: (r) => <p>Detail for {r.name}</p>,
    })
    expect(rowOf('Plain run').className).toContain('shadow-[inset_3px_0_0_var(--brand-solid)]')
    const panel = screen.getByText('Detail for Plain run').closest('tr')!
    expect(panel.className).toContain('shadow-[inset_3px_0_0_var(--brand-solid)]')
  })
})

describe('DataTable loading', () => {
  const lines = (container: HTMLElement) => container.querySelectorAll('[data-loading-line]')

  it('keeps its rows while it refreshes, with a line under the header and one under the last row', () => {
    const { container } = table({ loading: true })
    for (const run of ROWS) expect(screen.getByText(run.name)).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(lines(container)).toHaveLength(2)
    expect(container.querySelector('thead [data-loading-line="top"]')).not.toBeNull()
    expect(
      container.querySelector('tbody > tr:last-child [data-loading-line="bottom"]'),
    ).not.toBeNull()
  })

  it('keeps the lines out of the accessibility tree, so the rows count as they did', () => {
    const { container } = table({ loading: true })
    // The header and the three runs, and nothing for the two lines.
    expect(screen.getAllByRole('row')).toHaveLength(1 + ROWS.length)
    const hidden = container.querySelectorAll('tr[aria-hidden="true"]')
    expect(hidden).toHaveLength(2)
    for (const row of hidden) expect(row.querySelector('[data-loading-line]')).not.toBeNull()
  })

  it('does not blur, fade or cover the rows it keeps', () => {
    table({ loading: true })
    for (const run of ROWS) {
      const row = rowOf(run.name)
      expect(row.className).not.toMatch(/blur|opacity|pointer-events-none/)
    }
  })

  it('draws placeholders instead when there are no rows yet', () => {
    const { container } = table({ rows: [], loading: true, skeletonRows: 3 })
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')
    expect(lines(container)).toHaveLength(0)
    // The header and three placeholder rows.
    expect(screen.getAllByRole('row')).toHaveLength(1 + 3)
    expect(screen.queryByText('Nothing here yet')).not.toBeInTheDocument()
  })

  it('keeps responsive column classes aligned after the expansion column', () => {
    const { container } = table({
      rows: [],
      loading: true,
      expandToggle: 'button',
      renderExpanded: () => null,
      columns: [{ id: 'name', header: 'Name', cell: (r) => r.name, hideBelow: 'md' }],
    })
    const header = container.querySelector('thead tr')!.children
    const cells = container.querySelector('tbody tr')!.children
    expect(cells[1].className).toContain('md:table-cell')
    expect(header[1].className).toContain('md:table-cell')
  })

  it('draws placeholders rather than the old rows when a load follows an error', () => {
    const { container } = table({ loading: true, error: true, skeletonRows: 2 })
    expect(screen.queryByText('Plain run')).not.toBeInTheDocument()
    expect(lines(container)).toHaveLength(0)
    expect(screen.getAllByRole('row')).toHaveLength(1 + 2)
  })

  it('shows neither lines nor a busy table once it has loaded', () => {
    const { container } = table()
    expect(lines(container)).toHaveLength(0)
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy')
  })

  it('spans the lines across the columns that are showing', () => {
    const { container } = table({ loading: true })
    for (const cell of container.querySelectorAll('tr[aria-hidden="true"] td')) {
      expect(cell).toHaveAttribute('colspan', '1')
    }
  })
})

describe('DataTable loading, driven by a query or a transition', () => {
  const lines = (container: HTMLElement) => container.querySelectorAll('[data-loading-line]')
  const pageOne: Row[] = [
    { id: 'a', name: 'First run' },
    { id: 'b', name: 'Second run' },
  ]
  const pageTwo: Row[] = [{ id: 'c', name: 'Third run' }]
  const view = (rows: Row[], loading: boolean) => (
    <DataTable caption="Runs" columns={COLUMNS} rows={rows} rowId={(r) => r.id} loading={loading} />
  )

  it('follows a query that keeps its previous data: placeholders, rows, lines, rows', () => {
    // The first load: `rows={data?.rows ?? []}` and `loading={isFetching}`.
    const { container, rerender } = render(view([], true))
    expect(lines(container)).toHaveLength(0)
    expect(screen.queryByText('First run')).not.toBeInTheDocument()

    // The result lands.
    rerender(view(pageOne, false))
    const first = screen.getByText('First run')
    expect(lines(container)).toHaveLength(0)

    // The next page is requested. `keepPreviousData` leaves page one in `data`, and
    // `isFetching` is true again.
    rerender(view(pageOne, true))
    expect(lines(container)).toHaveLength(2)
    // The same rows, not redrawn, so there is no flash between the two states.
    expect(screen.getByText('First run')).toBe(first)

    // Page two lands.
    rerender(view(pageTwo, false))
    expect(screen.getByText('Third run')).toBeInTheDocument()
    expect(screen.queryByText('First run')).not.toBeInTheDocument()
    expect(lines(container)).toHaveLength(0)
  })

  it('keeps the rows readable and the controls working while the lines run', async () => {
    const user = userEvent.setup()
    const onSortChange = vi.fn()
    const { container } = render(
      <DataTable
        caption="Runs"
        columns={[{ id: 'name', header: 'Run', cell: (r: Row) => r.name, sortKey: 'name' }]}
        rows={pageOne}
        rowId={(r) => r.id}
        loading
        onSortChange={onSortChange}
      />,
    )
    expect(lines(container)).toHaveLength(2)
    // Nothing covers the table: it can still be sorted, so a second request replaces the first.
    await user.click(within(screen.getByRole('columnheader', { name: /Run/ })).getByRole('button'))
    expect(onSortChange).toHaveBeenCalledTimes(1)
  })

  it('draws the lines once under StrictMode', () => {
    const { container } = render(<StrictMode>{view(pageOne, true)}</StrictMode>)
    expect(lines(container)).toHaveLength(2)
  })

  it('works with a React 19 async transition: the old rows stay while it is pending', async () => {
    function TransitionHost({ load }: { load: () => Promise<Row[]> }) {
      const [rows, setRows] = useState(pageOne)
      const [pending, startTransition] = useTransition()
      return (
        <>
          <button
            type="button"
            onClick={() =>
              startTransition(async () => {
                const next = await load()
                // An update after an `await` needs a transition of its own.
                startTransition(() => setRows(next))
              })
            }
          >
            Next page
          </button>
          {view(rows, pending)}
        </>
      )
    }

    const user = userEvent.setup()
    let land!: (rows: Row[]) => void
    const load = vi.fn(
      () =>
        new Promise<Row[]>((resolve) => {
          land = resolve
        }),
    )
    const { container } = render(<TransitionHost load={load} />)
    await user.click(screen.getByRole('button', { name: 'Next page' }))

    await waitFor(() => expect(lines(container)).toHaveLength(2))
    expect(screen.getByText('First run')).toBeInTheDocument()
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')

    await act(async () => land(pageTwo))
    await waitFor(() => expect(screen.getByText('Third run')).toBeInTheDocument())
    expect(lines(container)).toHaveLength(0)
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy')
  })
})

describe('DataTable minBodyHeight="page"', () => {
  // jsdom lays nothing out, so a row is taken as one line: `h-13` and its border.
  // The DOM here rewrites `calc()` into a sum.
  const rowsTall = (n: number) => `calc(${n}px + ${n * 3.25}rem)`
  const table = (props: Partial<DataTableProps<ActionRow>>, totalElements = 25) =>
    render(
      <DataTable
        {...actionProps}
        minBodyHeight="page"
        pagination={{ page: 3, size: 10, totalElements, onPageChange: () => {} }}
        {...props}
      />,
    )

  it('leaves room under a short page for the rows it is missing', () => {
    table({})
    expect(screen.getByRole('table').style.marginBottom).toBe(rowsTall(9))
  })

  it('counts the skeleton rows while loading', () => {
    table({ rows: [], loading: true, skeletonRows: 4 })
    expect(screen.getByRole('table').style.marginBottom).toBe(rowsTall(6))
  })

  it('gives an error the height of a page', () => {
    table({ error: true })
    const alert = screen.getByRole('alert')
    expect(alert.style.minHeight).toBe('max(22rem, 10px + 32.5rem)')
    expect(screen.getByRole('table').style.marginBottom).toBe('')
  })

  it('goes by the measured height of the data rows, and keeps it while loading', () => {
    // jsdom has no `offsetHeight`, so give rows one: data rows 80px, an opened panel 500px.
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        return this.hasAttribute('data-open') ? 80 : 500
      },
    })
    try {
      const props: DataTableProps<ActionRow> = {
        ...actionProps,
        minBodyHeight: 'page',
        renderExpanded: () => 'Details',
        expandedIds: ['a'],
        pagination: { page: 3, size: 10, totalElements: 60, onPageChange: () => {} },
      }
      const { rerender } = render(<DataTable {...props} />)
      const table = screen.getByRole('table')
      expect(table.style.marginBottom).toBe('720px')

      // A new page size changes how many rows are missing.
      const larger = { ...props.pagination!, size: 25 }
      rerender(<DataTable {...props} pagination={larger} />)
      expect(table.style.marginBottom).toBe('1920px')

      // Nothing on screen to measure: the last reading stands.
      rerender(<DataTable {...props} rows={[]} loading skeletonRows={4} />)
      expect(table.style.marginBottom).toBe('480px')
    } finally {
      delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight
    }
  })

  it('adds nothing when there is only one page', () => {
    table({}, 3)
    expect(screen.getByRole('table').style.marginBottom).toBe('')
  })

  it('adds nothing without the value', () => {
    table({ minBodyHeight: undefined })
    expect(screen.getByRole('table').style.marginBottom).toBe('')
  })
})

describe('DataTable selection in odd states', () => {
  const props: DataTableProps<ActionRow> = {
    caption: 'Rows',
    columns: [{ id: 'name', header: <b>Name</b>, sortKey: 'name', cell: (r) => r.name }],
    rows: [
      { id: 'org 1', name: 'Bayshore Foods' },
      { id: 'org 2', name: 'Crestview Builders' },
    ],
    rowId: (r) => r.id,
    selectedIds: [],
    onSelectionChange: () => {},
  }

  it('offers no rows to select-all in the error state', async () => {
    const onSelectionChange = vi.fn()
    render(<DataTable {...props} error onSelectionChange={onSelectionChange} />)
    const all = screen.queryByRole('checkbox', { name: /Select all/ })
    if (all) await userEvent.click(all)
    expect(onSelectionChange).not.toHaveBeenCalledWith(['org 1', 'org 2'])
  })

  it('puts one group of radios behind a limit of one', () => {
    render(<DataTable {...props} maxSelections={1} />)
    const [first, second] = screen.getAllByRole<HTMLInputElement>('radio')
    expect(first.name).not.toBe('')
    expect(second.name).toBe(first.name)
  })

  it('says "1 selected", not the id, for a pick on another page', () => {
    render(<DataTable {...props} maxSelections={1} selectedIds={['org 9']} />)
    expect(screen.getByText('1 selected')).toBeInTheDocument()
  })

  it('gives a sortable element header no "[object Object]" tooltip', () => {
    render(<DataTable {...props} onSortChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Name' })).not.toHaveAttribute('title')
  })
})

describe('DataTable selection, focus and announcement', () => {
  function Picking(props: Partial<DataTableProps<Row>>) {
    const [selected, setSelected] = useState<string[]>([])
    return (
      <DataTable
        caption="Runs"
        columns={COLUMNS}
        rows={ROWS}
        rowId={(r) => r.id}
        rowLabel={(r) => r.name}
        selectedIds={selected}
        onSelectionChange={setSelected}
        {...props}
      />
    )
  }
  const region = (container: HTMLElement) => container.querySelector('[aria-live]')
  const pick = (name: string) => screen.getByRole('checkbox', { name: `Select ${name}` })
  const clear = () => screen.getByRole('button', { name: 'Clear' })

  it('has its live region before the first pick, so that pick is announced', async () => {
    const { container } = render(<Picking />)
    const before = region(container)
    expect(before).toBeInTheDocument()
    expect(before).toBeEmptyDOMElement()
    await userEvent.click(pick('Failed run'))
    expect(region(container)).toBe(before)
    expect(before).toHaveTextContent('1 selected')
    await userEvent.click(clear())
    expect(before).toBeEmptyDOMElement()
  })

  it('has no live region without selection', () => {
    const { container } = table()
    expect(region(container)).not.toBeInTheDocument()
  })

  it('select all speaks for the rows on this page only', async () => {
    const { rerender } = render(<Picking />)
    const all = () => screen.getByRole('checkbox', { name: 'Select all rows on this page' })
    await userEvent.click(pick('Failed run'))
    expect(all()).toBePartiallyChecked()

    // The next page, with the first page's pick still held.
    rerender(<Picking rows={[{ id: 'd', name: 'Later run' }]} />)
    expect(all()).not.toBePartiallyChecked()
    expect(all()).not.toBeChecked()
    await userEvent.click(all())
    expect(all()).toBeChecked()
    expect(screen.getByText('2 selected')).toBeInTheDocument()
  })

  it('Clear gives focus to select all', async () => {
    render(<Picking />)
    await userEvent.click(pick('Waiting run'))
    await userEvent.click(clear())
    expect(screen.getByRole('checkbox', { name: 'Select all rows on this page' })).toHaveFocus()
  })

  it('Clear gives focus to the picked radio where one row is picked at a time', async () => {
    render(<Picking maxSelections={1} />)
    const radio = screen.getByRole('radio', { name: 'Select Waiting run' })
    await userEvent.click(radio)
    await userEvent.click(clear())
    expect(radio).toHaveFocus()
  })

  it('Clear gives focus to the table when no row is left to pick', async () => {
    const { rerender } = render(<Picking />)
    await userEvent.click(pick('Failed run'))
    rerender(<Picking rows={[]} />)
    await userEvent.click(clear())
    expect(screen.getByRole('table', { name: 'Runs' })).toHaveFocus()
  })
})
