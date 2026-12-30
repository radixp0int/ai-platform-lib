# DataGrid

A table with its search, filters, selection and export, as one component. It
takes every `DataTable` prop (row actions, row tones, rows that open and the
rest are in the [DataTable notes](../data-table/README.md)), plus these.

```tsx
<DataGrid
  searchLabel="Search and filter tenants"
  caption="Tenants"
  columns={columns}
  rows={pageRows}
  rowId={(t) => t.id}
  rowLabel={(t) => t.name}
  fields={fields}              // what the panel, chips and quick picks draw
  terms={terms}                // searches, narrowings, values picked from the data
  onTermsChange={setTerms}
  termFields={TERM_FIELDS}     // what typing can narrow to and find values in
  onReset={resetFields}
  defaultOpen
  defaultPinned
  selectedIds={selected}
  onSelectionChange={setSelected}
  maxSelections={3}
  exportFormats={['csv', 'json']}
  onExport={(format, scope) => …}
  pagination={{ page, size, totalElements, onPageChange: setPage, onSizeChange: setSize, sizeOptions: [10, 25, 50] }}
/>
```

## With TanStack Query

Pass the `useQuery` result as `query`, and the rows yourself:

```tsx
const tenants = useQuery({
  queryKey: ['tenants', filters, page, sort],
  queryFn: () => fetchTenants({ filters, page, sort }),
  placeholderData: keepPreviousData,
})

<DataGrid
  query={tenants}
  rows={tenants.data?.rows ?? []}
  totalCount={tenants.data?.total}
  detail="Sorted by name, A to Z"
  {...rest}
/>
```

That gives the two loading lines while it fetches, the error state with Try
again when the first load fails, a Refresh button and "updated 2 min ago". A
refetch that fails keeps the rows, shows a red cross on the button and raises an
error toast, so mount `Toaster` once. The grid needs no query library: it reads
`isFetching`, `isLoadingError`, `dataUpdatedAt` and `refetch`, with `isPending` and `fetchStatus`
so that a first load that is offline shows loading, not an empty list. `loading`,
`error`, `onRetry`, `onRefresh` and `updatedAt` each win over `query`.

## The header

It is drawn once there is something for it: `query`, `onRefresh`, `updatedAt`,
`summary`, `detail`, `title` or `headerEnd`. Without any of them the grid looks
as before.

| Prop        | What it does                                                                        |
| ----------- | ----------------------------------------------------------------------------------- |
| `summary`   | The first row: "12 of 15 tenants". Left out, the `resultCount` label over the total |
| `detail`    | After it, such as the sort, then how old the rows are                               |
| `title`     | Only for a grid no page heading names. It takes the first row, `summary` the second |
| `headerEnd` | Anything else on the right, after Refresh and Export                                |

With a header, Export moves into it and picked rows export from the bulk bar:
"Export 2 rows", while the header's button says "Export all".

## Refresh without a query

`onRefresh` alone draws the button. Return the promise to get the tick or the
cross; it failed if it rejects, or resolves to `{ isError: true }`.

```tsx
<DataGrid onRefresh={reload} updatedAt={loadedAt} loading={loading} {...rest} />
```

`onRefreshSuccess` hears of a refresh that landed. `onRefreshError` replaces the
error toast, so say the failure there. The lines run while the promise is
pending, so `loading` is only needed for fetches the button did not start.
`RefreshButton` is the same button on its own, for a `DataTable`'s `toolbar`.

## The search box

| You do                    | It shows                                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Click it while it's empty | Quick picks: a row per date (its short presets) and per filter with six options or fewer.                                    |
| Type "bay"                | Matches from the data ("Bayshore Foods" in Name), matching filters and dates, then search every field and narrow to a field. |
| Press Enter               | The top suggestion becomes a chip and the menu closes.                                                                       |
| Click it again            | The quick picks.                                                                                                             |
| Backspace while empty     | Removes the last chip.                                                                                                       |

Chips that would not fit on one line with room left to type fold into the count
on the Filters button, and so does every chip in a grid narrower than 840px.
The panel then lists them under **Applied**, each removable, with Clear all.
Without a panel (no `fields`, or `showPanel={false}`) they wrap onto more lines.

A value picked from the data is a term with `exact: true` (its chip says "name
is"). Filter it as an exact match. Matches come from `rows` by default; pass
`findMatches` to look through every row, or ask a server, or `false` for none.

### The shortcut to the search box

`searchShortcut` sets the key that jumps to the search box from anywhere on the
page, and the badge at its right edge says it for the platform in use:

| `searchShortcut`    | Mac      | Windows and Linux | Notes                                                    |
| ------------------- | -------- | ----------------- | -------------------------------------------------------- |
| `'mod+k'` (default) | ⌘K       | Ctrl+K            | ⌘ or Ctrl both work, on either.                          |
| `'/'`               | /        | /                 | Pressed on its own; ignored while typing in a field.     |
| `'ctrl+shift+f'`    | ⌃⇧F      | Ctrl+Shift+F      | `ctrl`, `alt` (or `option`) and `shift` are spelled out. |
| `false`             | no badge | no badge          | No shortcut.                                             |

The field also announces it to screen readers with `aria-keyshortcuts`. The same
syntax works on `Omnibox`'s `shortcut`, and `shortcutLabel` gives the badge text
for any shortcut.

## The panel

In a grid at least 1120px wide, the panel floats under the toolbar or docks
beside the table when pinned. The docked panel scrolls within the table's height.
In a narrower grid, the Filters button expands the panel above the rows inside
the table frame. Filters update immediately and the table stays interactive.
Done or Escape from the panel closes it and returns focus to the Filters
button. Applied filters and the desktop pin preference persist when the grid
changes width.

With `showSearch={false}`, the grid keeps filters visible. They sit above the
table in a narrow grid.

## Selection

`maxSelections={1}` draws radio buttons: a new pick, or a click on the row,
replaces the old one. A larger limit keeps the latest picks and drops the
oldest. Select-all only shows when the page fits under the limit.

## Export

One format and no selection: a plain "Export CSV" button. Two formats, or rows
selected: a menu, which with a selection asks for selected or all matching rows.
With a [header](#the-header) there is no asking: the header exports every match
and the bulk bar exports the picked rows. The grid builds no file. `toCsv`, `toJson` and `downloadFile` do it for rows in
hand.

## Pagination

`pagination` draws pages and rows per page under the rows, with the same props
as `Pagination`. `totalPages` is worked out from `totalElements` and `size` when
left out; leave out `onSizeChange` to hide rows per page. It dims while
`loading` and hides while there are no rows at all.

## States

The rows area is never shorter than `minBodyHeight` (`22rem`), so loading,
nothing yet (`emptyAction`), no match (filters on, listed as chips with Clear
all) and an error (`error`, `onRetry`) all keep the same frame.

That floor is about seven rows, so a short last page of a longer page still shrinks.
`minBodyHeight="page"` holds a whole page's height while there is more than one page; the
[DataTable README](../data-table/README.md#datatable-height) has the details. Rows per page
offers 10, 25 and 50 unless `sizeOptions` says otherwise.

`loading` with no rows yet (the first load) draws skeleton rows. With rows on screen
(a refresh after a filter, sort or page change) they stay as they are, unblurred, and two
orange lines run left to right, one under the header and one under the last row.
[With TanStack Query](#with-tanstack-query), `query` does this. The DataTable README has the
React 19 `useTransition` version.
