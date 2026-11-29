# DataTable sorting

The table sorts nothing itself. A header becomes a button, the host gets the new
`Sort[]`, and the rows it passes back are already in order. What the table adds is
which columns may sort, how values compare, and a request that never names a field
the backend cannot order by.

## Which columns sort

A column sorts when it has a `sortKey`, and neither it nor the table has switched
sorting off.

| Setting                         | Effect                                                                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `sortKey: 'created_at'`         | The header is a button. The key is what goes on the wire, and is often the API's name, not the column's `id`.                |
| `sortable: false`               | Keeps the key and turns the column off: no button, no arrows, never in the request. For a field the backend cannot order by. |
| `sortable={false}` on the table | Every column off, for an endpoint that takes no `sort` at all.                                                               |

A sort in the host's state that names a column that is off is ignored: no arrows, no
`aria-sort`, rows as they came. `isColumnSortable` is the one place that decides, and the
header, `sortRows` and `toSortParam` all ask it.

## Server-side, or all rows in the browser

```ts
// Paged: ask the server, and leave the parameter off when nothing enabled is sorted.
const sort = toSortParam(state, columns)
fetch(`/api/tenants?page=1${sort ? `&sort=${sort}` : ''}`)

// Everything loaded: sort here, with the same columns.
const rows = sortRows(all, state, columns)
```

Both read the same `columns`, so a column switched off is off for both.

## How values compare (`sortRows`)

`sortType` says how, and defaults to `text`.

| `sortType` | Compares                                                                                            |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `text`     | Without regard to case or accents, and numbers inside text as numbers: "Suite 2" before "Suite 10". |
| `number`   | As numbers, so 88 comes before 412. Numeric strings are read; "n/a" counts as missing.              |
| `date`     | As moments. ISO strings, `Date` objects and epoch numbers all work; unreadable counts as missing.   |

A row with nothing to compare goes last whichever way the column sorts, because
"unknown" is neither the smallest nor the largest. Equal rows keep the order they came in.
`sortValue` reads the value when the column shows something derived, such as seats in use out
of a `[used, total]` pair, or when `sortKey` is not a property of the row.

`sortRows` returns the same array when there is nothing to sort by, and never changes the one it
was given.

# DataTable row actions

`rowActions` is the trailing column of per-row controls. Give it a function and it draws whatever
you return. Give it a list of `RowAction`s and the table draws the controls itself: the first
`showVisible` as buttons, the rest in a ⋯ menu that works with nothing more from you.

```tsx
<DataTable
  rowLabel={(t) => t.name}
  actionsHeader="visible"
  rowActions={[
    { id: 'view', label: 'View details', icon: <EyeIcon />, onSelect: openDetails },
    { id: 'edit', label: 'Edit', icon: <PencilIcon />, onSelect: edit },
    { id: 'copy', label: 'Copy tenant ID', icon: <CopyIcon />, onSelect: copyId },
    {
      id: 'delete',
      label: 'Delete tenant…',
      icon: <TrashIcon />,
      tone: 'danger',
      separatorBefore: true,
      disabled: (t) => t.id === currentId,
      hint: (t) => (t.id === currentId ? 'You are in it' : undefined),
      onSelect: remove,
    },
  ]}
/>
```

That draws View details and Edit as icon buttons and a ⋯ holding Copy tenant ID, a rule and Delete.

| Setting                            | Effect                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `showVisible` (default `2`)        | How many are buttons. Enough to show them all leaves no ⋯; `0` leaves only the ⋯.                                        |
| `menuOnly`                         | Keeps an action in the ⋯, so a row that hides a button does not pull a menu entry up into its place.                     |
| `href`                             | Makes a visible action a link (it does not call `onSelect`). In the menu the item calls `onSelect`.                      |
| `variant: 'primary'`               | Fills a text button in, for the row's one call to action.                                                                |
| `icon`                             | With one, a visible action is an icon button. Without, a small text button. In the menu the glyph is optional.           |
| `hidden`, `disabled`, `hint`       | A value, or a function of the row. A hidden action is left out before counting, so the next one moves up into its place. |
| a text `hint` on a disabled button | Its tooltip; the button stays focusable.                                                                                 |
| `tone: 'danger'`                   | Colours the menu item, and a text button. An icon button stays neutral.                                                  |
| `separatorBefore`                  | A rule above the item when it is in the menu. Not drawn above the first one.                                             |
| `labels.rowAction`, `moreActions`  | The buttons' accessible names ("Edit for Bayshore Foods"), and the ⋯'s ("More actions for …").                           |

Pass `rowLabel`, or the names use the row id.

The column's width follows from `showVisible` when every visible action has an icon: two buttons and
the ⋯ fit in `124px`, and each button after adds `34px`. A text button's width is not known to the
table, so give `actionsWidth` for one.

The ⋯ menu opens below its button, lined up with its right edge, and opens upward instead when it
would run off the bottom of the screen and there is more room above. Escape closes it and returns
focus to the ⋯; so does choosing an item, before the action runs. Clicks in the cell never toggle an
expandable row. With `rowActionsVisible="hover"` the ⋯ stays showing while its menu is open.

# DataTable column header, visibility and row state

| Setting                                 | Effect                                                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `actionsHeader` (default `'hidden'`)    | The actions column is always named "Actions" for screen readers. `'visible'` also draws the word, ending over the buttons.  |
| `rowActionsVisible` (default `'hover'`) | `'hover'` shows actions on hover, focus, selection or an open row, and always on touch. `'always'` draws them on every row. |
| `expandToggle` (default `'row'`)        | With `renderExpanded`: `'row'` opens on a click anywhere on the row. `'button'` adds a chevron and leaves the row inert.    |
| `rowTone(row)`                          | A 3px edge down the row's left side: `'error'`, `'warning'`, `'info'`, `'success'`, or `undefined` for none.                |

## Row tones

The tone names are `Alert`'s, and so are the colours: `'warning'` (amber) for a row that waits on
a person, `'error'` (red) for a failed one. The edge is an inset shadow, so no cell moves, and it
stays through hover, focus and selection. Say the state in a cell too; the colour only reinforces
it. `RowTone` and `ROW_TONE_EDGE` are exported for rows a table draws itself.

## Rows that open

With `expandToggle="button"` the chevron is named by `labels.expandRow`, and an open row has a
rail only if `rowTone` gives it one. Use it for rows full of links, where a click on the row
should open nothing.
