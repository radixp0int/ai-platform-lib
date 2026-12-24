// What a picked scope is called, how it is recorded on a question, and how a
// record is put back. No React, so a host can use these where it asks.
import type { AskedOverChip } from '../../engine/types'
import type { SourceNoun, SourceRange, SourceScope, SourceScopeOptions } from './types'

/** The date ranges a source scope offers unless you pass your own. */
export const SOURCE_RANGES: SourceRange[] = [
  { value: 'any', label: 'Any time' },
  { value: '7', label: '7 days', summary: 'last 7 days' },
  { value: '30', label: '30 days', summary: 'last 30 days' },
  { value: 'custom', label: 'Custom', custom: true },
]

/** What a source scope calls what it picks, unless you pass your own noun. */
export const SOURCE_NOUN: SourceNoun = { one: 'source', many: 'sources' }

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

function resolve({ noun = SOURCE_NOUN, ranges = SOURCE_RANGES, defaultRange }: SourceScopeOptions) {
  return { noun, ranges, defaultRange: defaultRange ?? ranges[0]?.value ?? 'any' }
}

/** A scope that narrows nothing. */
export function emptySourceScope(options: SourceScopeOptions = {}): SourceScope {
  return { picked: [], range: resolve(options).defaultRange }
}

/** Whether a scope picks, searches or dates anything narrower than the default. */
export function isSourceScopeNarrowed(scope: SourceScope, options: SourceScopeOptions = {}) {
  const { defaultRange } = resolve(options)
  return scope.picked.length > 0 || !!scope.search || scope.range !== defaultRange
}

/** "Nov 1", from `2026-11-01`. */
const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

/** The words for a range that narrows, or nothing for the default one. */
function rangeWords(scope: SourceScope, options: SourceScopeOptions) {
  const { ranges, defaultRange } = resolve(options)
  if (scope.range === defaultRange) return ''
  const range = ranges.find((r) => r.value === scope.range)
  if (!range) return ''
  if (!range.custom) return range.summary ?? range.label.toLowerCase()
  if (scope.from && scope.to) return `${day(scope.from)} to ${day(scope.to)}`
  if (scope.from) return `since ${day(scope.from)}`
  return scope.to ? `up to ${day(scope.to)}` : 'any dates'
}

/** The picker's own words: "All sources", "2 sources, last 30 days". */
export function sourceScopeLabel(scope: SourceScope, options: SourceScopeOptions = {}) {
  const { noun } = resolve(options)
  const count = scope.picked.length
  const who = scope.search
    ? `Matching “${scope.search.query}”${count ? ` + ${count}` : ''}`
    : count === 0
      ? `All ${noun.many}`
      : count === 1
        ? scope.picked[0].name
        : `${count} ${noun.many}`
  const when = rangeWords(scope, options)
  return when ? `${who}, ${when}` : who
}

/** The same, to sit inside a sentence: "Reading from all sources". */
export function sourceScopePhrase(scope: SourceScope, options: SourceScopeOptions = {}) {
  const { noun } = resolve(options)
  const label = sourceScopeLabel(scope, options)
  if (scope.search) return `${noun.many} m${label.slice(1)}`
  return scope.picked.length === 0 ? `a${label.slice(1)}` : label
}

/**
 * The scope as chips, to record on a question (`useChat`'s `captureScope`) and
 * to compare with later. Empty when nothing is narrowed.
 */
export function sourceScopeChips(
  scope: SourceScope,
  options: SourceScopeOptions = {},
): AskedOverChip[] {
  const { noun } = resolve(options)
  const when = rangeWords(scope, options)
  const range: AskedOverChip[] = when
    ? [
        {
          kind: 'scope',
          label: capital(when),
          ref: {
            group: 'range',
            value: [scope.range, scope.from ?? '', scope.to ?? ''].join(':'),
          },
        },
      ]
    : []
  const search: AskedOverChip[] = scope.search
    ? [
        {
          kind: 'query',
          prefix: 'Name contains',
          label: scope.search.query,
          count: scope.search.count,
          ref: { group: 'search', value: scope.search.query },
        },
      ]
    : []
  return [
    ...range,
    ...search,
    ...scope.picked.map((source): AskedOverChip => ({
      kind: 'facet',
      prefix: capital(noun.one),
      label: source.name,
      ref: { group: 'source', value: source.id },
    })),
  ]
}

/** Recorded chips back to a scope, for "Use these filters again". */
export function sourceScopeFromChips(
  chips: AskedOverChip[],
  options: SourceScopeOptions = {},
): SourceScope {
  const scope = emptySourceScope(options)
  for (const chip of chips) {
    if (!chip.ref) continue
    if (chip.ref.group === 'range') {
      const [range, from, to] = chip.ref.value.split(':')
      scope.range = range
      if (from) scope.from = from
      if (to) scope.to = to
    } else if (chip.ref.group === 'search') {
      scope.search = { query: chip.ref.value, count: chip.count ?? undefined }
    } else if (chip.ref.group === 'source') {
      scope.picked.push({ id: chip.ref.value, name: chip.label })
    }
  }
  return scope
}
