import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button } from '../../primitives/button'
import { SegmentedControl } from '../../primitives/segmented-control'
import { Toaster } from '../../primitives/toast'
import {
  NARROW_TABLET,
  NARROW_VIEWPORTS,
  PAGE_VIEWPORTS,
  PORTRAIT,
  TABLET,
} from '../../recipes/story-viewports'
import { DataGrid } from './data-grid'
import { useDemoQuery } from './demo-query.fixtures'
import { AddTenant, TenantsGrid, type TenantsGridProps } from './data-grid.example'
import { ROWS } from './data-grid.fixtures'

const DOCS = `
A list page in one component: a table with its search, filters, selection,
export and pagination. Every story is live.

**What it is built from**

| Part | Component | What it does here |
| --- | --- | --- |
| Rows | **DataTable** (\`DataTableView\`) | Columns, sorting, selection (\`maxSelections\`), expandable rows, row actions, and the loading, empty and error states at a 22rem floor. Every \`DataTable\` prop works on \`DataGrid\`. |
| Search box | **Omnibox** + quick picks | Click it while empty for quick picks. Type for values from the data first ("bay" → Bayshore Foods in Name), then matching filters, then search or narrow. Each pick is a chip. |
| Filters | **FilterPanel** | Draws \`fields\`. In a wide grid, floats or docks when pinned. In a narrow grid, expands above the rows inside the table frame. |
| Pages | **Pagination** | The \`pagination\` prop: pages, rows per page, and the range on show. Dims while loading, hidden with no rows. \`minBodyHeight="page"\` keeps the pager still on a short last page. |
| Selection | **BulkBar** | The count ("2 of 3 selected", "Crestview Builders selected") and the host's \`bulkActions\`. |
| Export | **Button**, **Popover**, **Menu**, **RadioGroup** | A plain "Export CSV" button for one format; a menu for two, which asks for selected or all rows when some are selected. With a header, picked rows export from the bulk bar instead. |
| Header | **RefreshButton** | Optional: the count (or a title), the sort and the age of the rows, with Refresh and Export. \`query\` takes a TanStack Query result. |
| No match | **StateMessage**, **FilterChip** | With filters on and nothing left: the filters as chips to remove, and Clear all. |

The grid holds no data. Rows, filters, terms, sort, page and selection are the
host's. \`findMatches\`, \`termMatches\` and \`downloadRows\` cover the usual
in-memory host; a paged API does the same with query parameters.
`

const meta = {
  title: 'Components/DataGrid',
  component: DataGrid,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    viewport: PAGE_VIEWPORTS,
    docs: { description: { component: DOCS } },
  },
} satisfies Meta<typeof DataGrid>

export default meta
type Story = StoryObj<typeof meta>

// The stories render their own host, which owns the state; the grid's props are its.
const render = (node: React.ReactNode) => ({ render: () => <>{node}</> }) as unknown as Story

/**
 * The everyday list: search, sorting, pagination and a CSV export. No panel and
 * no selection. Type a name and press Enter.
 */
export const SimpleList: Story = render(
  <TenantsGrid filters={false} selectable={false} exportFormats={['csv']} />,
)

/**
 * Everything on: the docked panel, quick picks and typed matches, selection
 * with bulk actions, export to CSV or JSON, and pagination.
 */
export const Everything: Story = render(
  <TenantsGrid
    bulkActions={
      <>
        <Button variant="inverse" size="sm">
          Change status
        </Button>
        <Button variant="inverse" size="sm">
          Assign owner
        </Button>
      </>
    }
  />,
)

/** The full table and its on-demand filters in landscape. */
export const Tablet: Story = { ...Everything, globals: TABLET }

/** The same grid in portrait and dark mode. */
export const Portrait: Story = { ...Everything, globals: PORTRAIT }

function PickOneHost() {
  const [picked, setPicked] = useState<string[]>([])
  const name = ROWS.find((t) => t.id === picked[0])?.name
  return (
    <div className="flex flex-col gap-3">
      <TenantsGrid
        maxSelections={1}
        exportFormats={['csv']}
        defaultOpen={false}
        onSelected={setPicked}
        bulkActions={
          <Button variant="inverse" size="sm">
            Open
          </Button>
        }
      />
      <p className="text-ui-sm text-ink-soft" data-testid="picked">
        Picked: <b className="text-ink-strong">{name ?? 'nothing yet'}</b>
      </p>
    </div>
  )
}

/**
 * Choosing one record, as a picker does: `maxSelections={1}` draws radio
 * buttons, and a new pick (or a click on the row) replaces the last. A higher
 * limit keeps the latest picks instead, for "compare up to three".
 */
export const PickOne: Story = render(<PickOneHost />)

const STATES = [
  { value: 'rows', label: 'Rows' },
  { value: 'loading', label: 'Loading' },
  { value: 'refreshing', label: 'Refreshing' },
  { value: 'empty', label: 'Nothing yet' },
  { value: 'nomatch', label: 'No match' },
  { value: 'error', label: 'Error' },
] as const

function StatesHost() {
  const [state, setState] = useState<(typeof STATES)[number]['value']>('empty')
  const [retries, setRetries] = useState(0)
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        label="State"
        value={state}
        options={[...STATES]}
        onValueChange={(v) => setState(v as typeof state)}
        className="self-start"
      />
      <TenantsGrid
        // A fresh host for each state, so "No match" starts from its filter.
        key={state}
        // Loading is the first load, with no rows yet; Refreshing keeps the rows it has.
        rows={state === 'empty' || state === 'loading' ? [] : undefined}
        loading={state === 'loading' || state === 'refreshing'}
        error={state === 'error'}
        onRetry={() => setRetries((n) => n + 1)}
        emptyAction={<AddTenant />}
        initialTerms={
          state === 'nomatch' ? [{ id: 'none', field: null, value: 'zebra' }] : undefined
        }
        initialStatuses={state === 'nomatch' ? ['active'] : undefined}
      />
      {retries > 0 && <p className="text-ui-xs text-ink-soft">Try again pressed {retries}×</p>}
    </div>
  )
}

/**
 * Loading (the first load, as skeleton rows), refreshing (rows kept, two orange lines running),
 * nothing yet, no match and an error, in one frame at one height (`minBodyHeight`, 22rem), so
 * the page never jumps between them.
 */
export const States: Story = render(<StatesHost />)

/**
 * `searchShortcut` is the key that jumps to the search box, and the badge says it for the
 * platform. The default, `mod+k`, reads ⌘K on a Mac and Ctrl+K on Windows. This one is `/`, a
 * slash on its own, which is ignored while someone is typing in a field. `false` turns it off.
 */
export const SearchShortcut: Story = render(<TenantsGrid searchShortcut="/" />)

function QueryHost({
  fails,
  ...rest
}: { fails?: (attempt: number) => boolean } & TenantsGridProps) {
  const query = useDemoQuery({ fails })
  return (
    <>
      <TenantsGrid {...rest} query={query} />
      <Toaster />
    </>
  )
}

const BULK = (
  <Button variant="inverse" size="sm">
    Change status
  </Button>
)

/**
 * The grid run from a TanStack Query result: `query={tenants}` gives the loading
 * lines, the Refresh button, the "updated" time and the first-load error. The
 * header leads with the count, since the page heading already names the table.
 * Refresh is on its right with Export, and picked rows export from the bulk bar.
 *
 * ```tsx
 * const tenants = useQuery({ queryKey, queryFn, placeholderData: keepPreviousData })
 *
 * <DataGrid
 *   query={tenants}
 *   rows={tenants.data?.rows ?? []}
 *   totalCount={tenants.data?.total}
 *   summary={`${tenants.data?.total ?? 0} tenants`}
 *   detail="Sorted by name, A to Z"
 *   // …columns, filters, selection and pagination as usual
 * />
 * ```
 *
 * The story stands in for `useQuery` with a timer, so the library needs no
 * query library of its own.
 */
export const WithQuery: Story = render(<QueryHost defaultOpen={false} bulkActions={BULK} />)

/**
 * Every other refresh fails: a red cross on the button and an error toast, and
 * the rows and their age stay as they were. `onRefreshError` replaces the toast,
 * and `onRefreshSuccess` hears of the ones that land.
 */
export const RefreshFails: Story = render(
  <QueryHost defaultOpen={false} fails={(attempt) => attempt % 2 === 1} />,
)

/**
 * `title` is for a grid no page heading names: on its own, or one of several on
 * a page. It takes the first row, and the count joins the rest under it.
 */
export const WithTitle: Story = render(<QueryHost title="All tenants" defaultOpen={false} />)

const MANY: Pick<TenantsGridProps, 'initialStatuses' | 'initialTerms'> = {
  initialStatuses: ['active', 'pending'],
  initialTerms: [
    { id: 't1', field: 'name', value: 'a' },
    { id: 't2', field: 'contact', value: 'an' },
    { id: 't3', field: 'email', value: 'example' },
    { id: 't4', field: null, value: 'e' },
  ],
}

/**
 * Chips that would not fit on one line, beside room to type, fold into the
 * count on Filters, and the panel lists them. Remove a few and they come back.
 */
export const FoldedFilters: Story = render(
  <QueryHost {...MANY} defaultOpen={false} defaultPinned={false} />,
)

/** On a narrow tablet, the smallest screen supported, the chips are always the count. */
export const NarrowTablet: Story = {
  ...render(<QueryHost initialStatuses={['active']} defaultOpen={false} defaultPinned={false} />),
  parameters: { viewport: NARROW_VIEWPORTS },
  globals: NARROW_TABLET,
}
