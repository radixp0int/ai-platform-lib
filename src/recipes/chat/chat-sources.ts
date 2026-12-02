// What a chat in this tenant can read: the sources Ingestion lists, as the
// composer's picker shows them.
import type { PickerSource, SourceScope } from '../../chat/components/source-picker'
import { KIND_LABEL, SOURCES, type Source } from '../ingestion/ingestion.fixtures'

/**
 * Documents updated in the last 30 and 7 days, by source. The fixture keeps no
 * history, so these are example figures.
 */
const UPDATED: Record<string, [month: number, week: number]> = {
  'Vendor contracts': [58, 14],
  'Help centre articles': [41, 9],
  'Product catalogue feed': [63, 18],
  'Incident runbooks': [22, 5],
  'Pricing sheets API': [12, 0],
  'Support playbook': [12, 4],
  'Procurement FAQ': [6, 1],
  'Security standards': [5, 2],
  'Onboarding guide': [1, 0],
  'Data retention rules': [1, 0],
  'Policy manual v7': [1, 1],
  'Expense policy 2026': [1, 1],
}

/** A source's documents within the scope's dates. A custom range reads as the month. */
function within(source: Source, range: string) {
  if (range === 'any') return source.documents
  const [month, week] = UPDATED[source.name] ?? [0, 0]
  return range === '7' ? week : month
}

function noteOf(source: Source): PickerSource['note'] {
  // No date: Ingestion and the canned answers each keep their own.
  if (source.status === 'failing') return { text: 'Sync failing', warning: true }
  if (source.status === 'queued') return { text: 'Waiting for first sync' }
  return source.status === 'syncing' ? { text: 'Syncing' } : undefined
}

/** The sources, the fullest first, counted within the picked dates. */
export function chatSources(scope: SourceScope): PickerSource[] {
  return [...SOURCES]
    .sort((a, b) => b.documents - a.documents)
    .map((source) => ({
      id: source.id,
      name: source.name,
      kind: KIND_LABEL[source.kind],
      note: noteOf(source),
      count: within(source, scope.range),
      disabled: source.documents === 0,
    }))
}

/** How many documents a question asked now would read. */
export function documentsIn(scope: SourceScope) {
  const picked = new Set(scope.picked.map((p) => p.id))
  return SOURCES.filter((s) => picked.size === 0 || picked.has(s.id)).reduce(
    (total, source) => total + within(source, scope.range),
    0,
  )
}
