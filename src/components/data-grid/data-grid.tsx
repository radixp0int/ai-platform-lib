import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { shortcutLabel } from '../../lib/keyLabels'
import { withDefaults } from '../../lib/withDefaults'
import { Button } from '../../primitives/button'
import { SectionLabel } from '../../primitives/section-label'
import { CalendarIcon, FunnelIcon } from '../../primitives/icons'
import {
  BulkBar,
  clampSelection,
  DataTableView,
  MIN_BODY_HEIGHT,
  selectionLabel,
  StateMessage,
} from '../data-table'
import { focusSelection } from '../data-table/selection-focus'
import { FilterPanel } from '../filter-panel'
import { Omnibox, type OmniboxChip, type OmniboxGroup } from '../omnibox'
import { RefreshControl } from '../refresh-button/refresh-control'
import { useRefresh } from '../refresh-button/useRefresh'
import { AppliedChips } from './applied-chips'
import { ExportMenu } from './export-menu'
import {
  buildChips,
  buildQuickRows,
  buildSuggestionGroups,
  countActive,
  findMatches as findInRows,
  type SuggestionGroupSpec,
} from './filterModel'
import { GridHeader } from './grid-header'
import { QuickFilters } from './quick-filters'
import { useChipFold } from './useChipFold'
import { useUpdatedAgo } from './useUpdatedAgo'
import { useResultAnnouncement } from './useResultAnnouncement'
import { DEFAULT_GRID_LABELS } from './labels'
import type { DataGridLabels, DataGridProps } from './types'
import { observeSize } from '../../lib/observeSize'
import { useOutsidePress } from '../../hooks/useOutsidePress'

const kbd =
  'shrink-0 rounded border border-line bg-canvas px-1.5 py-0.5 text-label font-bold text-ink-soft pointer-coarse:hidden'

// Leave room for the 17rem rail and a wide table before docking.
const DOCK_MIN_WIDTH = 1120

/**
 * A table with its search, filters, selection and export, as one component.
 *
 * **The search box** does both kinds of filtering. Focused while empty, it
 * offers quick picks: a row for each date and each small filter. Typing swaps
 * them for what was typed: values from the data ("Bayshore Foods" in Name),
 * the filters and dates that match, then search every field or narrow to one.
 * Whatever is chosen becomes a chip; click the box again for the quick picks.
 *
 * **The panel** draws the same `fields`. In a wide grid it floats under the toolbar
 * or docks beside the table when pinned. In a narrow grid it expands above
 * the rows and shares the table's frame.
 *
 * **Selection** is the table's, with `maxSelections` for a limit, and the bulk
 * bar spans the grid.
 *
 * **The header** appears once there is something for it: a `query` or
 * `onRefresh`, a `summary`, `detail`, `title` or `headerEnd`. Refresh and Export
 * sit on its right, and picked rows export from the bulk bar. Without a header,
 * Export sits right of the search box.
 *
 * **Chips** that would not fit beside the typing, or any at all in a narrow
 * grid, fold into the count on Filters and are listed in the panel.
 *
 * Inert about data, like everything in the library: it holds only what is on
 * screen (the text being typed, whether the panel is open and where). Rows,
 * filters, terms, sort and selection are the host's.
 */
export function DataGrid<T>({
  searchLabel,
  searchShortcut = 'mod+k',
  fields = [],
  terms = [],
  onTermsChange,
  termFields = [],
  findMatches,
  onReset,
  showSearch = true,
  showPanel = true,
  defaultOpen = false,
  defaultPinned = false,
  onPinnedChange,
  panelTitle = 'Filters',
  exportFormats,
  onExport,
  totalCount,
  toolbarEnd,
  bulkActions,
  query,
  onRefresh,
  onRefreshSuccess,
  onRefreshError,
  updatedAt,
  summary,
  detail,
  title,
  headerEnd,
  labels: overrides,
  className = '',
  ...table
}: DataGridProps<T>) {
  const t = withDefaults<DataGridLabels>(DEFAULT_GRID_LABELS, overrides)
  const panelId = useId()
  const gridRef = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const insidePointer = useRef<Event | null>(null)
  const filtersRef = useRef<HTMLButtonElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(defaultOpen)
  const [pinned, setPinned] = useState(defaultPinned)
  const [compact, setCompact] = useState(false)
  const [inlineOpen, setInlineOpen] = useState(false)
  const [expandedDate, setExpandedDate] = useState<string | undefined>()

  const hasPanel = showPanel && fields.length > 0
  // With no toolbar, the filters stay visible at every width.
  const railOnly = hasPanel && !showSearch
  const docked = railOnly || (hasPanel && !compact && open && pinned)
  const floating = hasPanel && showSearch && !compact && open && !pinned
  const inline = hasPanel && showSearch && compact && inlineOpen
  const panelOpen = compact ? inlineOpen : open
  const sideBySide = docked && !compact

  // Watch the grid itself so the panel reflows even inside a narrow card on desktop.
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!hasPanel || !grid) return
    let wasCompact: boolean | undefined
    const measure = () => {
      const width = grid.clientWidth
      if (!width) return
      const narrow = width < DOCK_MIN_WIDTH
      if (narrow === wasCompact) return
      if (panelRef.current?.matches(':focus-within')) {
        filtersRef.current?.focus({ preventScroll: true })
      }
      wasCompact = narrow
      if (!narrow) setInlineOpen(false)
      setCompact(narrow)
    }
    return observeSize(measure, grid)
  }, [hasPanel])

  // Floating only: a docked panel is part of the page and must not vanish when
  // you click the table it is filtering.
  useOutsidePress(
    floating,
    () => [anchorRef.current],
    (event) => {
      if (insidePointer.current !== event) setOpen(false)
    },
  )
  // Closed from inside, by Escape or its ×: focus goes back to the button that opened it.
  const closeFloating = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) {
      filtersRef.current?.focus({ preventScroll: true })
    }
    setOpen(false)
  }, [])
  useEffect(() => {
    if (!floating) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) closeFloating()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
    }
  }, [floating, closeFloating])

  const setTerms = onTermsChange ?? (() => {})
  // Read once: "Last 30 days" means the same days for as long as the grid is open.
  const [today] = useState(() => new Date())
  const active = countActive(fields)
  const chipSpecs = buildChips({ fields, terms, termFields, onTermsChange: setTerms, today })
  const chips: OmniboxChip[] = chipSpecs.map((chip) => ({
    id: chip.id,
    prefix: chip.prefix || undefined,
    label: (
      <>
        {chip.text}
        {chip.detail && <span className="ml-1 font-medium">{chip.detail}</span>}
      </>
    ),
    removeLabel: t.removeFilter(chip.name),
    title: chip.name,
    onRemove: chip.remove,
  }))

  const matches =
    !onTermsChange || findMatches === false || !draft.trim()
      ? []
      : findMatches
        ? findMatches(draft)
        : findInRows(draft, table.rows, termFields)

  const groupLabel: Record<SuggestionGroupSpec['id'], string> = {
    matches: t.matches,
    search: t.searchEvery,
    terms: t.narrowToField,
    dates: t.dates,
    values: t.values,
  }
  const glyphFor = (groupId: SuggestionGroupSpec['id'], glyph?: string) =>
    groupId === 'dates' ? (
      <CalendarIcon width={12} height={12} />
    ) : groupId === 'values' ? (
      <FunnelIcon width={12} height={12} />
    ) : (
      glyph
    )
  const groups: OmniboxGroup[] = buildSuggestionGroups({
    query: draft,
    fields,
    terms,
    termFields,
    onTermsChange: setTerms,
    today,
    matches,
    labels: t,
  })
    // Without a host for terms, typing can still set the panel's fields, and nothing else.
    .filter((g) => onTermsChange || g.id === 'dates' || g.id === 'values')
    .map((group) => ({
      id: group.id,
      label: groupLabel[group.id],
      items: group.items.map((item) => ({
        id: item.id,
        icon: glyphFor(group.id, item.glyph),
        label: (
          <>
            {item.lead}
            <strong className="font-extrabold text-ink-strong">{item.strong}</strong>
            {item.tail}
          </>
        ),
        hint: item.hint,
        onSelect: () => {
          item.run()
          setDraft('')
        },
      })),
    }))

  const quickRows = buildQuickRows(fields, today)

  const closeInlineFilters = () => {
    setInlineOpen(false)
    filtersRef.current?.focus({ preventScroll: true })
  }
  const handleInlineEscape = (event: ReactKeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    closeInlineFilters()
  }

  const openCustom = (fieldId: string, close: () => void) => {
    setExpandedDate(fieldId)
    close()
    if (compact) {
      setInlineOpen(true)
      filtersRef.current?.focus({ preventScroll: true })
    } else {
      setOpen(true)
    }
  }

  const clearAll = () => {
    if (terms.length) setTerms([])
    onReset?.()
  }

  // Selection, and what the bulk bar and export say about it.
  const selectable = Boolean(table.onSelectionChange)
  const selected = clampSelection(table.selectedIds ?? [], table.maxSelections)

  // A `query` fills in whatever the host did not say for itself.
  const fetchAgain = onRefresh ?? (query ? () => query.refetch() : undefined)
  // With the error state on screen, a toast would only say it twice.
  const shownInPlace = Boolean(table.error ?? query?.isLoadingError) && table.rows.length === 0
  const { phase, refresh } = useRefresh({
    onRefresh: fetchAgain,
    onSuccess: onRefreshSuccess,
    onError: onRefreshError ?? (shownInPlace ? () => {} : undefined),
    failedMessage: t.refreshFailed!,
  })
  // Offline before the first answer, nothing is fetching and nothing is known: not an empty list.
  const waiting = query?.isPending && query.fetchStatus === 'paused'
  const fetching = Boolean(table.loading ?? (query?.isFetching || waiting))
  const loading = fetching || phase === 'busy'
  const error = table.error ?? query?.isLoadingError
  // The error state, and Try again with it, gives way to loading rows. Focus moves to
  // Refresh first, which stays.
  const refreshRef = useRef<HTMLButtonElement>(null)
  const retry = () => {
    refreshRef.current?.focus({ preventScroll: true })
    refresh()
  }
  const onRetry = table.onRetry ?? (fetchAgain ? retry : undefined)
  // `0` and an invalid `Date` both mean no rows have arrived.
  const stamp = Number(updatedAt ?? query?.dataUpdatedAt)
  const arrived = stamp > 0 ? stamp : undefined
  const ago = useUpdatedAgo(arrived)
  const busy = Boolean(loading || error)
  const matching = totalCount ?? table.rows.length

  const filtering = active > 0 || terms.length > 0
  // No match means no rows, so no pages: `page` has nothing to hold here.
  const floor =
    !table.minBodyHeight || table.minBodyHeight === 'page' ? MIN_BODY_HEIGHT : table.minBodyHeight
  const noMatch =
    filtering && !loading && !error && table.rows.length === 0 ? (
      <StateMessage
        icon={<FunnelIcon width={20} height={20} />}
        title={t.noMatchTitle}
        body={t.noMatchBody}
        minHeight={floor}
        actions={
          <Button size="sm" onClick={clearAll}>
            {t.clearAll}
          </Button>
        }
      >
        <AppliedChips
          chips={chipSpecs}
          removeLabel={t.removeFilter}
          className="flex max-w-[44rem] flex-wrap justify-center gap-1.5"
        />
      </StateMessage>
    ) : undefined

  const count = totalCount ?? table.pagination?.totalElements ?? table.rows.length
  const announced = useResultAnnouncement({
    filters: chipSpecs.map((chip) => `${chip.id} ${chip.text} ${chip.detail ?? ''}`).join('\n'),
    message: count === 0 && filtering ? t.noMatchTitle : t.resultCount!(count),
    busy,
  })

  // Chips that would not fit fold into the count, and are listed in the panel instead.
  // Without a panel there is nowhere else to list them, so they stay and wrap.
  const folded = useChipFold({
    gridRef,
    enabled: hasPanel && showSearch,
    signature: chipSpecs.map((chip) => `${chip.id} ${chip.text} ${chip.detail ?? ''}`).join('\n'),
    // Focus must not go with what is about to: a chip in the box, or one in the panel's list.
    onChange: (next, field) => {
      const held = document.activeElement?.closest(
        next ? '[data-omnibox-chip]' : '[data-applied-filters]',
      )
      if (held && (next ? field : gridRef.current)?.contains(held)) {
        filtersRef.current?.focus({ preventScroll: true })
      }
    },
  })
  // Clearing a field filter takes `onReset`. Without it, only typed terms can all go.
  const clearable = Boolean(onReset) || chipSpecs.every((chip) => chip.id.startsWith('term:'))
  const applied = folded && chipSpecs.length > 0 && (
    <div data-applied-filters="" className="flex flex-col gap-2">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <SectionLabel size="sm">{t.appliedFilters!(chipSpecs.length)}</SectionLabel>
        {clearable && (
          <button
            type="button"
            onClick={() => {
              filtersRef.current?.focus({ preventScroll: true })
              clearAll()
            }}
            className="min-h-6 px-1 text-xs font-bold text-brand-fg"
          >
            {t.appliedClear}
          </button>
        )}
      </div>
      <AppliedChips
        chips={chipSpecs}
        removeLabel={t.removeFilter}
        className="flex flex-wrap gap-1.5"
        onEmptied={() => filtersRef.current?.focus({ preventScroll: true })}
      />
    </div>
  )
  const filterCount = folded ? chipSpecs.length : active

  const panel = (docked || floating) && (
    <FilterPanel
      applied={applied}
      title={panelTitle}
      fields={fields}
      activeCount={active}
      onReset={onReset}
      pinned={railOnly || pinned}
      onPinnedChange={
        railOnly
          ? undefined
          : (next) => {
              setPinned(next)
              onPinnedChange?.(next)
            }
      }
      onClose={railOnly ? undefined : closeFloating}
      expandedDate={expandedDate}
      onExpandedDateChange={setExpandedDate}
      layout={docked ? 'fill' : 'card'}
      className={docked ? '' : 'shadow-[0_12px_32px_var(--shadow-raised)]'}
    />
  )

  const canExport = Boolean(onExport && exportFormats && exportFormats.length > 0)
  // `title={flag && 'x'}` is no title.
  const given = (part: unknown) => part != null && part !== false && part !== ''
  const titled = given(title)
  const hasHeader = [title, summary, detail, headerEnd, updatedAt, fetchAgain].some(given)
  const picked = selectable ? selected.length : 0
  const exportDisabled = busy || (matching === 0 && selected.length === 0)
  // With a header, export of everything sits there, and picked rows export from the bulk bar.
  const headerExport = canExport && (
    <ExportMenu
      formats={exportFormats!}
      selectedCount={0}
      totalCount={matching}
      disabled={busy || matching === 0}
      onExport={onExport!}
      labels={t}
      fixedScope="all"
      label={picked ? t.exportEvery : undefined}
    />
  )
  // Before the first rows, there is no count to give.
  const unknown = table.rows.length === 0 && (loading || error) && !arrived
  const counted = unknown ? undefined : t.resultCount!(count)

  return (
    <div
      ref={gridRef}
      className={['flex min-w-0 flex-col gap-3', className].filter(Boolean).join(' ')}
    >
      {/* What a search or filter came to, for a screen reader. Always here: a live
      region has to be in the page before its words are. */}
      <div role="status" className="sr-only">
        {announced}
      </div>
      {hasHeader && (
        <GridHeader
          title={titled ? title : undefined}
          summary={summary ?? counted}
          detail={detail}
          updated={
            loading && table.rows.length > 0
              ? t.updating
              : ago !== undefined
                ? t.updatedAgo!(ago)
                : undefined
          }
          actions={
            (fetchAgain || canExport || headerEnd) && (
              <>
                {fetchAgain && (
                  <RefreshControl
                    buttonRef={refreshRef}
                    phase={phase}
                    busy={loading}
                    label={t.refresh!}
                    refreshingLabel={t.refreshing!}
                    refreshedLabel={t.refreshed!}
                    onClick={refresh}
                    size="lg"
                  />
                )}
                {headerExport}
                {headerEnd}
              </>
            )
          }
        />
      )}
      {showSearch && (
        <div
          ref={anchorRef}
          onPointerDownCapture={(event) => {
            insidePointer.current = event.nativeEvent
          }}
          className="relative flex flex-wrap items-start gap-2.5"
        >
          {hasPanel && (
            <Button
              ref={filtersRef}
              variant={panelOpen ? 'primary' : 'secondary'}
              size="lg"
              aria-expanded={panelOpen}
              aria-controls={panelOpen ? panelId : undefined}
              onClick={
                compact ? () => setInlineOpen((value) => !value) : () => setOpen((value) => !value)
              }
              onKeyDown={compact && inlineOpen ? handleInlineEscape : undefined}
              icon={<FunnelIcon width={15} height={15} />}
            >
              {t.filters}
              {filterCount > 0 && (
                <span
                  className={`inline-grid min-w-5 place-items-center rounded-control px-1.5 text-label font-extrabold tabular-nums ${panelOpen ? 'bg-on-brand-solid/20' : 'bg-chip text-chip-fg'}`}
                >
                  {filterCount}
                </span>
              )}
              {folded && filterCount > 0 && <span className="sr-only">{t.filtersApplied}</span>}
            </Button>
          )}

          <Omnibox
            label={searchLabel}
            className="min-w-[min(100%,16rem)] basis-64 grow"
            placeholder={chips.length && !folded ? t.placeholderMore : t.placeholder}
            value={draft}
            onValueChange={setDraft}
            chips={chips}
            chipsHidden={folded}
            groups={groups}
            shortcut={searchShortcut || undefined}
            // The field announces the shortcut itself (aria-keyshortcuts), so the badge is for the eye.
            suffix={
              searchShortcut ? (
                <kbd aria-hidden="true" className={kbd}>
                  {shortcutLabel(searchShortcut)}
                </kbd>
              ) : undefined
            }
            // A filter that cannot be seen is not one to delete from the keyboard.
            onRemoveLast={folded ? undefined : () => chipSpecs[chipSpecs.length - 1]?.remove()}
            onMenuChange={(shown) => {
              if (shown && !compact && !pinned) setOpen(false)
            }}
            // Nothing to pick from (no dates, no small filters): typing is the only way in.
            quick={
              quickRows.length === 0
                ? undefined
                : ({ close }) => (
                    <QuickFilters
                      rows={quickRows}
                      datesLabel={t.dates}
                      valuesLabel={t.values}
                      customLabel={t.custom}
                      hint={t.quickHint}
                      onlyLabel={t.only}
                      onCustom={hasPanel ? (fieldId) => openCustom(fieldId, close) : undefined}
                    />
                  )
            }
          />

          {canExport && !hasHeader && (
            <ExportMenu
              formats={exportFormats!}
              selectedCount={picked}
              totalCount={matching}
              disabled={exportDisabled}
              onExport={onExport!}
              labels={t}
            />
          )}

          {toolbarEnd}

          {floating && (
            <div
              ref={panelRef}
              id={panelId}
              role="region"
              aria-label={panelTitle}
              className="absolute top-[calc(100%+8px)] left-0 z-30 max-h-[min(44rem,calc(100dvh-8rem))] w-[19rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-surface"
            >
              {panel}
            </div>
          )}
        </div>
      )}

      {selectable && (
        <BulkBar
          open={selected.length > 0}
          countLabel={selectionLabel(
            t,
            selected,
            table.rows,
            table.rowId,
            table.rowLabel,
            table.maxSelections,
          )}
          clearLabel={t.clearSelection}
          onClear={() => {
            focusSelection(frameRef.current)
            table.onSelectionChange?.([])
          }}
        >
          {canExport && hasHeader && (
            <ExportMenu
              formats={exportFormats!}
              selectedCount={selected.length}
              totalCount={matching}
              disabled={busy}
              onExport={onExport!}
              labels={t}
              fixedScope="selected"
              label={t.exportSelection(selected.length)}
              variant="inverse"
              size="sm"
            />
          )}
          {bulkActions}
        </BulkBar>
      )}

      <div
        ref={frameRef}
        className={[
          'grid min-w-0 overflow-hidden rounded-surface border border-line bg-panel-solid',
          sideBySide ? 'grid-cols-[auto_minmax(0,1fr)]' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {docked && (
          <div
            ref={panelRef}
            id={panelId}
            role="region"
            aria-label={panelTitle}
            // In two columns the table sets the height of the panel. A narrow
            // grid with no toolbar keeps the filters reachable above the table.
            className={
              sideBySide
                ? 'relative w-68 border-r border-line'
                : 'max-h-112 min-w-0 overflow-y-auto border-b border-line'
            }
          >
            <div className={sideBySide ? 'absolute inset-0' : undefined}>{panel}</div>
          </div>
        )}
        {inline && (
          <div
            ref={panelRef}
            id={panelId}
            role="region"
            aria-label={panelTitle}
            className="min-w-0 border-b border-line bg-canvas"
            onKeyDown={handleInlineEscape}
          >
            <FilterPanel
              applied={applied}
              fields={fields}
              layout="inline"
              expandedDate={expandedDate}
              onExpandedDateChange={setExpandedDate}
            />
            <div className="flex flex-wrap justify-end gap-2 px-4 pb-3">
              {onReset && (
                <Button variant="ghost" className="pointer-coarse:h-11" onClick={onReset}>
                  {t.filterReset}
                </Button>
              )}
              <Button className="pointer-coarse:h-11" onClick={closeInlineFilters}>
                {t.filterDone}
              </Button>
            </div>
          </div>
        )}
        <div className="flex min-w-0 flex-col">
          <DataTableView
            {...table}
            loading={loading}
            error={error}
            onRetry={onRetry}
            noMatch={noMatch}
            labels={t}
          />
        </div>
      </div>
    </div>
  )
}
