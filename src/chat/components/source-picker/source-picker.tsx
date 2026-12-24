import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '../../../primitives/button'
import { Checkbox } from '../../../primitives/checkbox'
import { FilterChip } from '../../../primitives/filter-chip'
import { IconButton } from '../../../primitives/icon-button'
import { ChevronDownIcon, FunnelIcon, SearchIcon, XIcon } from '../../../primitives/icons'
import { Popover } from '../../../primitives/popover'
import { SegmentedControl } from '../../../primitives/segmented-control'
import { TextInput } from '../../../primitives/text-input'
import {
  SOURCE_NOUN,
  SOURCE_RANGES,
  emptySourceScope,
  isSourceScopeNarrowed,
  sourceScopeLabel,
} from './source-scope'
import type { PickerSource, SourcePickerProps, SourceScope } from './types'

const WIDTH = 360
/** The height the open picker would like, with a few rows showing. */
const WANTED = 440
const LEAST = 240
/** How long typing has to stop before the host is asked. */
const SETTLE_MS = 200
/** Past this many, a long list's picks fold into one chip. */
const FOLD_PICKS_AT = 3

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** Where the picker opens from its button: below if there is room, else above. */
function placeBy(anchor: HTMLElement) {
  const box = anchor.getBoundingClientRect()
  const below = window.innerHeight - box.bottom - 14
  const above = box.top - 14
  const up = below < Math.min(WANTED, above)
  return {
    align: up ? ('above' as const) : ('start' as const),
    room: Math.max(LEAST, up ? above : below),
    width: Math.min(WIDTH, window.innerWidth - 16),
  }
}

/**
 * What the next question reads, chosen where it is asked: a button in the
 * composer that says so, and a short list under it.
 *
 * A short list of sources is searched here. A long one (`onSearch`) is searched
 * by the host: the picker shows what was picked and used lately, then the first
 * matches, and offers the search itself as one filter. Everything else belongs
 * in the app's full filters, which `onAllFilters` opens.
 *
 * Controlled: the host holds the scope, shares it with its filters, and records
 * it on each question with `sourceScopeChips`.
 */
export function SourcePicker({
  value,
  onValueChange,
  onChange,
  sources,
  onSearch,
  total = sources.length,
  matchCount,
  searching = false,
  count,
  unit = 'items',
  moreFilters = 0,
  onClear,
  noun = SOURCE_NOUN,
  ranges = SOURCE_RANGES,
  defaultRange,
  onAllFilters,
  allFiltersLabel = 'All filters',
  disabled = false,
  className = '',
}: SourcePickerProps) {
  const change = (scope: SourceScope) => (onValueChange ?? onChange)?.(scope)
  const options = { noun, ranges, defaultRange }
  const long = !!onSearch
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<ReturnType<typeof placeBy> | null>(null)
  const [find, setFind] = useState('')
  const [typing, setTyping] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const askRef = useRef(onSearch)
  askRef.current = onSearch

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => stopTimer, [])

  useLayoutEffect(() => {
    if (!open || !anchor) return
    const measure = () => setPlace(placeBy(anchor))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [open, anchor])

  const toggleOpen = () => {
    if (!open) {
      stopTimer()
      setFind('')
      setTyping(false)
      askRef.current?.('')
    }
    setOpen(!open)
  }

  const search = (words: string) => {
    setFind(words)
    if (!long) return
    stopTimer()
    setTyping(true)
    timer.current = setTimeout(() => {
      setTyping(false)
      askRef.current?.(words.trim())
    }, SETTLE_MS)
  }

  const narrowed = isSourceScopeNarrowed(value, options) || moreFilters > 0
  const label = moreFilters
    ? `${sourceScopeLabel(value, options)} +${moreFilters} ${moreFilters === 1 ? 'filter' : 'filters'}`
    : sourceScopeLabel(value, options)
  const picked = new Set(value.picked.map((p) => p.id))
  const toggle = ({ id, name }: PickerSource) =>
    change({
      ...value,
      picked: picked.has(id)
        ? value.picked.filter((p) => p.id !== id)
        : [...value.picked, { id, name }],
    })

  const term = find.trim()
  const busy = long && (typing || searching)
  const wanted = term.toLowerCase()
  // A ticked row stays where it is: a row that left the list would take the
  // keyboard's place with it.
  const listed = long
    ? sources
    : sources.filter((s) => `${s.name} ${s.kind ?? ''}`.toLowerCase().includes(wanted))
  const found = matchCount ?? sources.length
  const offerSearch = long && !busy && !!term && found > 0 && value.search?.query !== term
  const hint = long
    ? term
      ? busy
        ? ''
        : found > listed.length
          ? `Showing ${listed.length.toLocaleString()} of ${found.toLocaleString()}`
          : `${found.toLocaleString()} found`
      : `${total.toLocaleString()} in all`
    : value.picked.length
      ? `${value.picked.length} picked`
      : 'All are read. Pick to narrow.'
  const heading = long ? (term ? 'Matches' : 'Used lately') : capital(noun.many)
  const counted = (n: number) => `${n.toLocaleString()} ${n === 1 ? unit.slice(0, -1) : unit}`
  const custom = ranges.find((r) => r.value === value.range)?.custom

  const useAsFilter = () => {
    change({
      ...value,
      search: { query: term, count: found },
      // What the search already covers needs no tick of its own.
      picked: value.picked.filter((p) => !p.name.toLowerCase().includes(wanted)),
    })
    search('')
  }

  return (
    <span className={`flex min-w-0 items-center gap-0.5 ${className}`}>
      <button
        ref={setAnchor}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggleOpen}
        title={label}
        className={`inline-flex h-8 min-w-0 items-center gap-1.5 rounded-control px-2 text-ui-xs font-bold transition disabled:opacity-40 ${
          narrowed
            ? 'bg-chip text-chip-fg hover:bg-chip-hover'
            : open
              ? 'bg-tint/8 text-ink-strong'
              : 'text-ink-soft hover:bg-tint/8 hover:text-ink-strong'
        }`}
      >
        <span className="max-w-64 truncate @max-[26rem]/composer:max-w-28">{label}</span>
        <ChevronDownIcon width={12} height={12} className="shrink-0" />
      </button>
      {narrowed && (
        <>
          <IconButton
            size="sm"
            shape="rounded"
            disabled={disabled}
            aria-label={`Read all ${noun.many} again`}
            title={`Read all ${noun.many} again`}
            onClick={() => (onClear ? onClear() : change(emptySourceScope(options)))}
          >
            <XIcon width={13} height={13} />
          </IconButton>
          {count !== undefined && (
            <span className="ml-1 truncate text-xs font-bold text-ink-soft tabular-nums @max-[34rem]/composer:hidden">
              {counted(count)}
            </span>
          )}
        </>
      )}

      <Popover
        anchor={anchor}
        open={open && !!place}
        onOpenChange={setOpen}
        label={`Choose ${noun.many}`}
        width={place?.width ?? WIDTH}
        align={place?.align}
        className="!overflow-hidden !p-0"
      >
        <div className="flex min-h-0 flex-col gap-2 p-2.5" style={{ maxHeight: place?.room }}>
          <TextInput
            size="sm"
            className="w-full shrink-0"
            icon={<SearchIcon width={14} height={14} />}
            aria-label={`Find ${/^[aeiou]/i.test(noun.one) ? 'an' : 'a'} ${noun.one}`}
            placeholder={
              long
                ? `Search ${total.toLocaleString()} ${noun.many}`
                : `Find ${/^[aeiou]/i.test(noun.one) ? 'an' : 'a'} ${noun.one}`
            }
            value={find}
            onChange={(event) => search(event.target.value)}
          />
          {ranges.length > 1 && (
            <SegmentedControl
              label="Dates"
              value={value.range}
              options={ranges.map((r) => ({ value: r.value, label: r.label }))}
              onValueChange={(range) => change({ ...value, range })}
              className="[&_button]:flex-1 [&_button]:!px-1.5"
            />
          )}
          {custom && (
            <div className="flex shrink-0 gap-2">
              {(['from', 'to'] as const).map((end) => (
                <label
                  key={end}
                  className="flex min-w-0 flex-1 flex-col gap-1 text-label font-bold text-ink-soft"
                >
                  {capital(end)}
                  <TextInput
                    size="sm"
                    type="date"
                    className="w-full"
                    value={value[end] ?? ''}
                    onChange={(event) =>
                      change({ ...value, [end]: event.target.value || undefined })
                    }
                  />
                </label>
              ))}
            </div>
          )}

          {long && (value.search || value.picked.length > 0) && (
            <div role="group" aria-label="Picked" className="flex shrink-0 flex-wrap gap-1.5">
              {value.search && (
                <FilterChip
                  tone="query"
                  prefix="Name contains"
                  label={value.search.query}
                  count={value.search.count}
                  onRemove={() => change({ ...value, search: undefined })}
                />
              )}
              {value.picked.length > FOLD_PICKS_AT ? (
                <FilterChip
                  label={`${value.picked.length} picked`}
                  onRemove={() => change({ ...value, picked: [] })}
                />
              ) : (
                value.picked.map((source) => (
                  <FilterChip
                    key={source.id}
                    label={source.name}
                    className="max-w-full"
                    onRemove={() =>
                      change({
                        ...value,
                        picked: value.picked.filter((p) => p.id !== source.id),
                      })
                    }
                  />
                ))
              )}
            </div>
          )}

          <div className="flex shrink-0 items-baseline justify-between gap-2 px-1">
            <h3 className="m-0 text-label-sm font-extrabold tracking-[0.08em] text-ink-soft uppercase">
              {heading}
            </h3>
            <span className="text-xs text-ink-soft">{hint}</span>
          </div>
          <div className="min-h-12 shrink overflow-y-auto">
            {busy ? (
              <p
                role="status"
                className="m-0 flex items-center gap-2 px-1 py-2.5 text-ui-xs text-ink-soft"
              >
                <span
                  aria-hidden
                  className="size-3 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-none"
                />
                Searching…
              </p>
            ) : listed.length > 0 ? (
              <ul aria-label={heading} className="m-0 flex list-none flex-col p-0">
                {listed.map((source) => {
                  const line = [source.kind, source.note?.text].filter(Boolean).join(' · ')
                  return (
                    <li key={source.id}>
                      <Checkbox
                        className="w-full rounded-control px-1 py-1 hover:bg-tint/5 [&>span.grow]:min-w-0"
                        checked={picked.has(source.id)}
                        disabled={source.disabled}
                        onChange={() => toggle(source)}
                        meta={source.count?.toLocaleString()}
                        label={
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate font-bold text-ink-strong">
                              {source.name}
                            </span>
                            {line && (
                              <span
                                className={`truncate text-xs ${
                                  source.note?.warning ? 'font-bold text-warning' : 'text-ink-soft'
                                }`}
                              >
                                {line}
                              </span>
                            )}
                          </span>
                        }
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="m-0 px-1 py-2 text-ui-xs text-ink-soft">
                {term
                  ? `No ${noun.one} matches “${term}”. Try part of a name.`
                  : `No ${noun.many} to show yet.`}
              </p>
            )}
          </div>
          {offerSearch && (
            <button
              type="button"
              onClick={useAsFilter}
              className="flex shrink-0 items-center gap-2 rounded-control border border-dashed border-accent px-2.5 py-1.5 text-left text-xs font-bold text-accent-fg hover:bg-chip"
            >
              <FunnelIcon width={13} height={13} className="shrink-0" />
              Use “{term}” as a filter · {found.toLocaleString()}{' '}
              {found === 1 ? noun.one : noun.many}
            </button>
          )}
          {long && !term && (
            <p className="m-0 shrink-0 px-1 text-xs text-ink-soft">
              Search by name to find the rest.
            </p>
          )}

          {(count !== undefined || onAllFilters) && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line pt-2">
              <p aria-live="polite" className="m-0 px-1 text-xs font-bold text-ink-soft">
                {count !== undefined && `${counted(count)} in scope`}
              </p>
              {onAllFilters && (
                <Button
                  size="sm"
                  className="ml-auto"
                  onClick={() => {
                    setOpen(false)
                    onAllFilters()
                  }}
                >
                  {allFiltersLabel}
                </Button>
              )}
            </div>
          )}
        </div>
      </Popover>
    </span>
  )
}
