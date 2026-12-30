import { withDefaults } from '../../lib/withDefaults'
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { Checkbox } from '../../primitives/checkbox'
import { IconButton } from '../../primitives/icon-button'
import { RADIO_CLASS } from '../../primitives/radio-group'
import { Pagination } from '../pagination'
import { Button } from '../../primitives/button'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
  InboxIcon,
  RefreshIcon,
  TriangleAlertIcon,
} from '../../primitives/icons'
import { BulkBar } from './bulk-bar'
import { RowActions } from './row-actions'
import { actionsColumnWidth, DEFAULT_ACTIONS_WIDTH, DEFAULT_SHOW_VISIBLE } from './row-action-model'
import { directionFor, isColumnSortable, toggleSort } from './sorting'
import {
  canSelectAll,
  clampSelection,
  toggleAll as toggleAllOnPage,
  toggleSelection,
} from './selection'
import { focusSelection } from './selection-focus'
import { LoadingLine, SkeletonRows, StateRow } from './states'
import {
  DEFAULT_TABLE_LABELS,
  HEADER_HEIGHT,
  MIN_BODY_HEIGHT,
  ROW_HEIGHT,
  selectionLabel,
} from './labels'
import { ROW_TONE_EDGE } from './row-tone'
import type { Column, DataTableLabels, DataTableProps } from './types'
import { observeSize } from '../../lib/observeSize'

/** A radio in the selection column, for `maxSelections={1}`. */
function RowRadio({
  name,
  checked,
  label,
  onPick,
}: {
  /** One group per table, so the arrow keys move between its radios. */
  name: string
  checked: boolean
  label: string
  onPick: () => void
}) {
  return (
    <span className="relative inline-grid size-6 shrink-0 place-items-center">
      <input
        type="radio"
        data-select-row=""
        name={name}
        aria-label={label}
        checked={checked}
        onChange={onPick}
        className={RADIO_CLASS}
      />
    </span>
  )
}

const alignClass = (align: Column<unknown>['align']) =>
  align === 'end' ? 'text-right' : 'text-left'

/**
 * Written out in full rather than built from a template literal — Tailwind
 * scans source text for class names, and `hidden ${bp}:table-cell` produces
 * nothing at all in the stylesheet.
 */
const HIDE_BELOW: Record<NonNullable<Column<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
}

const hideClass = (c: { hideBelow?: Column<unknown>['hideBelow'] }) =>
  c.hideBelow ? HIDE_BELOW[c.hideBelow] : ''

/**
 * A row's click target is the row, but the row is not the control.
 *
 * `<tr>` carries an `onClick` for the mouse, and the first cell carries a real
 * `<button>` for everything else — so Tab reaches the toggle and a screen
 * reader announces it with `aria-expanded`. There is no caret: an open row says
 * so with a rail down its edge and a filled `Avatar`, and a closed one
 * underlines whatever the cell marks `data-row-title` on hover and focus. The
 * row click is convenience layered on top, never the only path, which is what
 * keeps this from being the `onClick`-on-a-div pattern it superficially
 * resembles.
 *
 * Clicks that begin inside another control — the checkbox, a row action, a
 * link — must not also toggle the row, hence the `closest` guard.
 */
const cameFromAnotherControl = (target: EventTarget | null) =>
  target instanceof Element && target.closest('button, a, input, select, textarea, label') !== null

/**
 * Which way a sortable column is sorted, as a pair of arrows.
 *
 * The arrow for the active direction is dark and the other is left grey, so the
 * column reads as "sorted this way, and could go that way" without a label. An
 * unsorted column shows the pair only while it is hovered or focused.
 */
function SortArrows({ dir }: { dir: 'asc' | 'desc' | null }) {
  const lit = 'text-ink-strong'
  const dim = 'text-ink-soft/45'
  return (
    <span
      aria-hidden="true"
      className={[
        'inline-flex shrink-0 items-center',
        dir ? '' : 'opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <ArrowUpIcon width={12} height={12} strokeWidth={2.2} className={dir === 'asc' ? lit : dim} />
      <ArrowDownIcon
        width={13}
        height={13}
        strokeWidth={2.2}
        className={`-ml-1 ${dir === 'desc' ? lit : dim}`}
      />
    </span>
  )
}

/**
 * The average height of the data rows on screen, in pixels, leaving out opened panels.
 * Undefined until there has been a row to measure; the last reading stays while there is none.
 */
function useRowHeight(table: RefObject<HTMLTableElement | null>, on: boolean, rows: unknown) {
  const [height, setHeight] = useState<number>()
  useLayoutEffect(() => {
    const el = table.current
    if (!on || !el) return
    const measure = () => {
      const all = el.tBodies[0]?.querySelectorAll<HTMLElement>(':scope > tr[data-open]') ?? []
      const total = [...all].reduce((sum, tr) => sum + tr.offsetHeight, 0)
      // Nothing measures in a table that is not being drawn (a hidden tab).
      if (total > 0) setHeight(total / all.length)
    }
    return observeSize(measure, el)
  }, [table, on, rows])
  return height
}

type ViewProps<T> = (Omit<DataTableProps<T>, 'labels' | 'toolbar' | 'bulkActions' | 'className'> & {
  /** Every word the table draws; the view has no defaults of its own. */
  labels: DataTableLabels
  /** Replaces the empty state when nothing matched the filters; `DataGrid` passes it. */
  noMatch?: ReactNode
}) & { className?: string }

/**
 * The table and its footer, with no frame around them.
 *
 * `DataTable` puts it in a card; `DataGrid` puts it in a frame beside the
 * filter panel. Same rows, same states, either way.
 */
export function DataTableView<T>({
  className = '',
  columns,
  rows,
  rowId,
  rowLabel,
  caption,
  minWidth = '680px',
  actionsWidth: actionsWidthProp,
  loading = false,
  skeletonRows = 5,
  sort = [],
  sortable = true,
  onSortChange,
  selectedIds,
  onSelectionChange,
  maxSelections,
  renderExpanded,
  expandedIds = [],
  onExpandedChange,
  expandToggle = 'row',
  rowActions,
  showVisible = DEFAULT_SHOW_VISIBLE,
  rowActionsVisible = 'hover',
  actionsHeader = 'hidden',
  rowTone,
  empty,
  emptyAction,
  noMatch,
  error,
  onRetry,
  minBodyHeight = MIN_BODY_HEIGHT,
  pagination,
  footer,
  labels: t,
}: ViewProps<T>) {
  const baseId = useId()

  const selectable = Boolean(onSelectionChange)
  const expandable = Boolean(renderExpanded)
  // A chevron button of its own opens the row, and the row itself stays inert:
  // for rows full of links, where a stray click should not open anything.
  const chevron = expandable && expandToggle === 'button'
  const single = maxSelections === 1
  const selected = clampSelection(selectedIds ?? [], maxSelections)

  // The error state shows no rows, so select-all has none to take.
  const pageIds = error ? [] : rows.map(rowId)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  // Mixed speaks for this page alone; the bulk bar counts what is picked elsewhere.
  const someSelected = !allSelected && pageIds.some((id) => selected.includes(id))
  const showSelectAll = canSelectAll(pageIds.length, maxSelections)

  // `rowActions` is a function that draws a row's controls, or a list the table draws itself.
  const actionList = typeof rowActions === 'function' ? undefined : rowActions
  const hasActions = typeof rowActions === 'function' || Boolean(actionList?.length)
  const actionsWidth =
    actionsWidthProp ??
    (actionList && actionsColumnWidth(actionList, showVisible)) ??
    DEFAULT_ACTIONS_WIDTH

  const extraCols = (chevron ? 1 : 0) + (selectable ? 1 : 0) + (hasActions ? 1 : 0)
  const totalCols = columns.length + extraCols
  const nameOf = (row: T) => (rowLabel ? rowLabel(row) : rowId(row))

  // A row that spans the table must span the columns that are showing. A
  // `colSpan` of `totalCols` while `hideBelow` has hidden some of them makes a
  // fixed-layout table invent phantom columns to fit it, and the header band
  // stops short of the frame. So the span is counted from the header.
  const tableRef = useRef<HTMLTableElement>(null)
  const [visibleCols, setVisibleCols] = useState(totalCols)
  useEffect(() => {
    const table = tableRef.current
    const headerRow = table?.tHead?.rows[0]
    if (!table || !headerRow) return
    const count = () => {
      const shown = [...headerRow.cells].filter((c) => c.offsetParent !== null).length
      setVisibleCols(shown || totalCols)
    }
    return observeSize(count, table)
  }, [totalCols])

  const toggleAll = () => onSelectionChange?.(toggleAllOnPage(selected, pageIds, maxSelections))
  const toggleRow = (id: string) =>
    onSelectionChange?.(toggleSelection(selected, id, maxSelections))

  const toggleExpanded = (id: string) =>
    onExpandedChange?.(
      expandedIds.includes(id) ? expandedIds.filter((v) => v !== id) : [...expandedIds, id],
    )

  // One radio per row picks on a row click too: there is nothing else for the row to do.
  const rowClick = expandable
    ? chevron
      ? null
      : (id: string) => toggleExpanded(id)
    : selectable && single
      ? (id: string) => toggleRow(id)
      : null

  // Loading with rows on screen is a refresh: they stay exactly as they are, and two lines
  // run (`LoadingLine`). With nothing to keep, or after an error, there is nothing to leave
  // standing, so placeholders hold the frame. Either way the table says it is busy.
  const placeholders = loading && (Boolean(error) || rows.length === 0)
  const refreshing = loading && !placeholders

  const totalPages = pagination
    ? (pagination.totalPages ??
      Math.max(1, Math.ceil(pagination.totalElements / Math.max(1, pagination.size))))
    : 1

  // `page`: with more than one page, a short one keeps the height of a full one, so the pager
  // stays where it was clicked. A single short result stays compact.
  const holdPage = minBodyHeight === 'page'
  const pageSize = holdPage && totalPages > 1 ? pagination!.size : 0
  const rowHeight = useRowHeight(tableRef, pageSize > 0, rows)
  const heightOfRows = (n: number) =>
    rowHeight ? `${n * rowHeight}px` : `calc(${n} * (${ROW_HEIGHT}))`
  // Rows the page is short of. With none drawn, the message takes the height instead.
  const drawn = placeholders ? skeletonRows : error ? 0 : rows.length
  const missing = drawn > 0 ? Math.max(0, pageSize - drawn) : 0

  const floor = minBodyHeight === 'none' ? undefined : holdPage ? MIN_BODY_HEIGHT : minBodyHeight
  const messageHeight = pageSize ? `max(${MIN_BODY_HEIGHT}, ${heightOfRows(pageSize)})` : floor

  const message = () => {
    if (error) {
      return (
        <StateRow
          colSpan={visibleCols}
          tone="danger"
          icon={<TriangleAlertIcon width={20} height={20} />}
          title={t.errorTitle}
          body={error === true ? t.errorBody : error}
          minHeight={messageHeight}
          actions={
            onRetry && (
              <Button size="sm" onClick={onRetry} icon={<RefreshIcon width={14} height={14} />}>
                {t.retry}
              </Button>
            )
          }
        />
      )
    }
    if (noMatch) {
      return (
        <tr>
          <td colSpan={visibleCols} className="p-0">
            {noMatch}
          </td>
        </tr>
      )
    }
    if (empty) {
      return (
        <tr>
          <td colSpan={visibleCols} className="p-0">
            <div
              className="flex flex-col items-center justify-center px-6 py-12"
              style={messageHeight ? { minHeight: messageHeight } : undefined}
            >
              {empty}
            </div>
          </td>
        </tr>
      )
    }
    return (
      <StateRow
        colSpan={visibleCols}
        icon={<InboxIcon width={20} height={20} />}
        title={t.emptyTitle}
        body={t.emptyBody}
        actions={emptyAction}
        minHeight={messageHeight}
      />
    )
  }

  return (
    <div className={`flex min-w-0 grow flex-col ${className}`}>
      {/* `relative`, so visually hidden text in a cell (the actions header) is placed against
          this box and scrolls with it. Without it, that text is placed against the page, and a
          table wider than the screen makes the whole page scroll sideways. */}
      <div
        className="relative min-w-0 grow overflow-x-auto"
        // The floor holds for a short page and while loading too, so the frame keeps one
        // height whether rows, skeletons or a message fill it.
        style={floor ? { minHeight: `calc(${floor} + ${HEADER_HEIGHT})` } : undefined}
      >
        <table
          ref={tableRef}
          aria-busy={loading || undefined}
          className="w-full table-fixed border-collapse text-left"
          style={{
            minWidth: minWidth === 'none' ? undefined : minWidth,
            // Under the table rather than inside it, so no row stretches to fill the space.
            marginBottom: missing ? heightOfRows(missing) : undefined,
          }}
        >
          <caption className="sr-only">{caption}</caption>

          <thead>
            <tr className="border-b border-line bg-canvas">
              {chevron && (
                <th scope="col" style={{ width: '40px' }} className="py-0 pr-0 pl-3">
                  <span className="sr-only">{t.expandRow('').trim()}</span>
                </th>
              )}
              {selectable && (
                <th scope="col" style={{ width: '44px' }} className="px-4 py-0">
                  {showSelectAll ? (
                    <Checkbox
                      data-select-all=""
                      aria-label={t.selectAll}
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleAll}
                    />
                  ) : (
                    <span className="sr-only">{t.selectRow('').trim()}</span>
                  )}
                </th>
              )}
              {columns.map((c) => {
                // One question, asked in one place: a column that cannot sort shows no
                // button, no arrows and no aria-sort, even if the host's sort names it.
                const canSort = isColumnSortable(c, sortable && Boolean(onSortChange))
                const dir = canSort ? directionFor(c.sortKey, sort) : null
                const head = (
                  <span className="min-w-0 truncate text-label-sm font-extrabold tracking-[0.07em] uppercase">
                    {c.header}
                  </span>
                )
                return (
                  <th
                    key={c.id}
                    scope="col"
                    style={c.width ? { width: c.width } : undefined}
                    aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={[
                      'h-11 truncate px-4 align-middle whitespace-nowrap text-ink-soft',
                      alignClass(c.align),
                      hideClass(c),
                      c.headerClassName ?? '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => onSortChange?.(toggleSort(c.sortKey!, sort))}
                        title={typeof c.header === 'string' ? t.sortBy(c.header) : undefined}
                        className={[
                          'group inline-flex max-w-full items-center gap-1 transition hover:text-ink-strong',
                          dir ? 'text-ink-strong' : '',
                          c.align === 'end' ? 'flex-row-reverse' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {head}
                        <SortArrows dir={dir} />
                      </button>
                    ) : (
                      head
                    )}
                  </th>
                )
              })}

              {hasActions &&
                (actionsHeader === 'visible' ? (
                  // `px-3`, like the cells below, so the word ends where the last button does.
                  <th
                    scope="col"
                    style={{ width: actionsWidth }}
                    className="h-11 truncate px-3 text-right align-middle whitespace-nowrap text-ink-soft"
                  >
                    <span className="text-label-sm font-extrabold tracking-[0.07em] uppercase">
                      Actions
                    </span>
                  </th>
                ) : (
                  <th scope="col" style={{ width: actionsWidth }} className="px-4">
                    <span className="sr-only">Actions</span>
                  </th>
                ))}
            </tr>
            {refreshing && <LoadingLine edge="top" colSpan={visibleCols} />}
          </thead>

          <tbody>
            {placeholders && (
              <SkeletonRows
                rows={skeletonRows}
                columns={totalCols}
                cellClasses={[
                  ...(chevron ? [''] : []),
                  ...(selectable ? [''] : []),
                  ...columns.map(hideClass),
                  ...(hasActions ? [''] : []),
                ]}
              />
            )}

            {!loading && (error || rows.length === 0) && message()}

            {!placeholders &&
              !error &&
              rows.map((row) => {
                const id = rowId(row)
                const isOpen = expandedIds.includes(id)
                const isSelected = selected.includes(id)
                // `aria-controls` is a list split on spaces, so an id can hold none.
                const panelId = `${baseId}-panel-${id.replace(/\s+/g, '-')}`
                const [first, ...rest] = columns
                const tone = rowTone?.(row)
                // The state edge, or for an open row with no tone, the brand rail. With a
                // chevron the chevron says the row is open, so the edge is the state's alone.
                const edge = tone
                  ? ROW_TONE_EDGE[tone]
                  : isOpen && !chevron
                    ? 'shadow-[inset_3px_0_0_var(--brand-solid)]'
                    : ''

                return (
                  <Fragment key={id}>
                    <tr
                      data-open={isOpen}
                      data-selected={isSelected}
                      data-tone={tone}
                      onClick={
                        rowClick
                          ? (e) => {
                              if (!cameFromAnotherControl(e.target)) rowClick(id)
                            }
                          : undefined
                      }
                      className={[
                        'group/row border-b border-line/70 transition',
                        edge,
                        isOpen
                          ? '[&_[data-avatar]]:bg-brand-solid [&_[data-avatar]]:text-on-brand-solid'
                          : isSelected
                            ? 'bg-chip/50'
                            : 'hover:bg-tint/4',
                        !isOpen &&
                          !chevron &&
                          'hover:[&_[data-row-title]]:underline has-[button:focus-visible]:[&_[data-row-title]]:underline [&_[data-row-title]]:decoration-ink-soft/40 [&_[data-row-title]]:decoration-[1.5px] [&_[data-row-title]]:underline-offset-4',
                        rowClick ? 'cursor-pointer' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {chevron && (
                        <td className="py-0 pr-0 pl-3">
                          <IconButton
                            size="sm"
                            shape="rounded"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            aria-label={t.expandRow(nameOf(row))}
                            title={t.expandRow(nameOf(row))}
                            onClick={() => toggleExpanded(id)}
                          >
                            <ChevronRightIcon
                              width={15}
                              height={15}
                              className={`transition-transform ${isOpen ? 'rotate-90' : ''}`}
                            />
                          </IconButton>
                        </td>
                      )}
                      {selectable && (
                        <td className="px-4">
                          {single ? (
                            <RowRadio
                              name={baseId}
                              label={t.selectRow(nameOf(row))}
                              checked={isSelected}
                              onPick={() => toggleRow(id)}
                            />
                          ) : (
                            <Checkbox
                              data-select-row=""
                              aria-label={t.selectRow(nameOf(row))}
                              checked={isSelected}
                              onChange={() => toggleRow(id)}
                            />
                          )}
                        </td>
                      )}

                      <td
                        className={[
                          'h-13 overflow-hidden px-4 text-ui text-ink',
                          alignClass(first.align),
                          hideClass(first),
                          first.cellClassName ?? '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {expandable && !chevron ? (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleExpanded(id)}
                            className="w-full text-left"
                          >
                            {first.cell(row)}
                          </button>
                        ) : (
                          first.cell(row)
                        )}
                      </td>

                      {rest.map((c) => (
                        <td
                          key={c.id}
                          className={[
                            'h-13 overflow-hidden px-4 text-ui text-ink',
                            alignClass(c.align),
                            hideClass(c),
                            c.cellClassName ?? '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        >
                          {c.cell(row)}
                        </td>
                      ))}

                      {hasActions && (
                        <td className="px-3">
                          <div
                            className={`flex items-center justify-end gap-0.5 ${
                              rowActionsVisible === 'always'
                                ? ''
                                : 'opacity-0 transition group-hover/row:opacity-100 group-data-[open=true]/row:opacity-100 group-data-[selected=true]/row:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100 [@media(hover:none)]:opacity-100'
                            }`}
                          >
                            {typeof rowActions === 'function' ? (
                              rowActions(row)
                            ) : (
                              <RowActions
                                actions={rowActions ?? []}
                                row={row}
                                name={nameOf(row)}
                                showVisible={showVisible}
                                labels={t}
                              />
                            )}
                          </div>
                        </td>
                      )}
                    </tr>

                    {expandable && isOpen && (
                      <tr className={`border-b border-line bg-canvas ${edge}`}>
                        <td
                          id={panelId}
                          colSpan={visibleCols}
                          className="px-4 py-4"
                          style={
                            selectable || chevron
                              ? {
                                  paddingLeft: `calc(${(selectable ? 44 : 0) + (chevron ? 40 : 0)}px + 1rem)`,
                                }
                              : undefined
                          }
                        >
                          {renderExpanded?.(row)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}

            {refreshing && <LoadingLine edge="bottom" colSpan={visibleCols} />}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalElements > 0 && (
        <Pagination {...pagination} totalPages={totalPages} busy={loading} />
      )}
      {footer}
    </div>
  )
}

/**
 * The table.
 *
 * Controlled and inert, like everything else in the library: it fetches
 * nothing, sorts nothing and remembers nothing. `rows` are already the page,
 * `sort` is already applied, selection and expansion are the host's. That is
 * what lets one fixture and one live endpoint satisfy the same props.
 *
 * A real `<table>` rather than a grid of divs. Row and column relationships
 * are what a screen reader navigates a table by, and `role="…"` sprinkled on
 * divs reproduces them only if every role is right — which is a worse bet than
 * the element that has them for free.
 *
 * For search, filters and export around it, use `DataGrid`.
 */
export function DataTable<T>({
  toolbar,
  bulkActions,
  labels,
  className = '',
  ...props
}: DataTableProps<T>) {
  const t = withDefaults(DEFAULT_TABLE_LABELS, labels)
  const selected = clampSelection(props.selectedIds ?? [], props.maxSelections)
  const frameRef = useRef<HTMLDivElement>(null)

  return (
    <div className={['flex min-w-0 flex-col gap-3', className].filter(Boolean).join(' ')}>
      {toolbar}

      {props.onSelectionChange && (
        <BulkBar
          open={selected.length > 0}
          countLabel={selectionLabel(
            t,
            selected,
            props.rows,
            props.rowId,
            props.rowLabel,
            props.maxSelections,
          )}
          clearLabel={t.clearSelection}
          onClear={() => {
            focusSelection(frameRef.current)
            props.onSelectionChange?.([])
          }}
        >
          {bulkActions}
        </BulkBar>
      )}

      <div
        ref={frameRef}
        className="flex min-w-0 flex-col overflow-hidden rounded-surface border border-line bg-panel-solid"
      >
        <DataTableView {...props} labels={t} />
      </div>
    </div>
  )
}
