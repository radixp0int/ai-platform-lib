import { describe, expect, it } from 'vitest'
import {
  emptySourceScope,
  isSourceScopeNarrowed,
  sourceScopeChips,
  sourceScopeFromChips,
  sourceScopeLabel,
  sourceScopePhrase,
} from './source-scope'
import type { SourceScope } from './types'

const two: SourceScope = {
  picked: [
    { id: 'a', name: 'Vendor contracts' },
    { id: 'b', name: 'Pricing sheets API' },
  ],
  range: '30',
}
const searched: SourceScope = {
  picked: [{ id: 'a', name: 'Vendor contracts' }],
  search: { query: 'invoice', count: 1284 },
  range: 'custom',
  from: '2026-11-01',
  to: '2026-11-24',
}

describe('source scope', () => {
  it('narrows nothing when empty', () => {
    const empty = emptySourceScope()
    expect(isSourceScopeNarrowed(empty)).toBe(false)
    expect(sourceScopeLabel(empty)).toBe('All sources')
    expect(sourceScopePhrase(empty)).toBe('all sources')
    expect(sourceScopeChips(empty)).toEqual([])
  })

  it('names the picks and the dates', () => {
    expect(sourceScopeLabel(two)).toBe('2 sources, last 30 days')
    expect(sourceScopeLabel({ picked: [two.picked[0]], range: 'any' })).toBe('Vendor contracts')
    expect(sourceScopeLabel(searched)).toBe('Matching “invoice” + 1, Nov 1 to Nov 24')
    expect(sourceScopePhrase(searched)).toBe('sources matching “invoice” + 1, Nov 1 to Nov 24')
  })

  it('takes the app’s noun and its own default range', () => {
    const options = {
      noun: { one: 'account', many: 'accounts' },
      ranges: [
        { value: '7', label: 'Last 7 days' },
        { value: '30', label: 'Last 30 days' },
      ],
      defaultRange: '30',
    }
    expect(emptySourceScope(options)).toEqual({ picked: [], range: '30' })
    expect(sourceScopeLabel({ picked: [], range: '30' }, options)).toBe('All accounts')
    expect(sourceScopeLabel({ picked: [], range: '7' }, options)).toBe('All accounts, last 7 days')
  })

  it('records the scope as chips, and puts it back from them', () => {
    expect(sourceScopeChips(two).map((c) => c.label)).toEqual([
      'Last 30 days',
      'Vendor contracts',
      'Pricing sheets API',
    ])
    for (const scope of [two, searched]) {
      expect(sourceScopeFromChips(sourceScopeChips(scope))).toEqual(scope)
    }
  })
})
