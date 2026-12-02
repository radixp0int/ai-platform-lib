import { describe, expect, it } from 'vitest'
import type { AskedOverChip, AskedOverScope } from '../../engine/types'
import { scopeChanged } from './scope'

const chip = (extra: Partial<AskedOverChip> = {}): AskedOverChip => ({
  kind: 'facet',
  label: 'Finance',
  prefix: 'Team',
  ...extra,
})
const recorded = (chips: AskedOverChip[], total = 100): AskedOverScope => ({
  total,
  chips,
  capturedAt: '2026-03-01T00:00:00Z',
})

describe('scopeChanged', () => {
  it('is false for the same filters', () => {
    expect(scopeChanged(recorded([chip()]), [chip()])).toBe(false)
    expect(scopeChanged(recorded([]), [])).toBe(false)
  })

  it('is false when the filters are the same in another order', () => {
    const a = chip({ label: 'A', prefix: 'X' })
    const b = chip({ label: 'B', prefix: 'Y' })
    expect(scopeChanged(recorded([a, b]), [b, a])).toBe(false)
  })

  it('is false when only a count moved, since new data is not a changed scope', () => {
    expect(scopeChanged(recorded([chip({ count: 3 })], 100), [chip({ count: 9 })])).toBe(false)
  })

  it('is true when a filter is added or removed', () => {
    expect(scopeChanged(recorded([chip()]), [])).toBe(true)
    expect(scopeChanged(recorded([]), [chip()])).toBe(true)
  })

  it('is true when a filter changed its value', () => {
    expect(scopeChanged(recorded([chip({ label: 'Finance' })]), [chip({ label: 'Legal' })])).toBe(
      true,
    )
  })

  it('tells filters apart by what they point at when they have a reference', () => {
    const one = chip({ ref: { group: 'team', value: 'finance' } })
    const same = chip({ ref: { group: 'team', value: 'finance' }, label: 'Renamed' })
    const other = chip({ ref: { group: 'team', value: 'legal' } })
    expect(scopeChanged(recorded([one]), [same])).toBe(false)
    expect(scopeChanged(recorded([one]), [other])).toBe(true)
  })

  it('tells a kind apart, and a missing prefix from an empty one', () => {
    expect(scopeChanged(recorded([chip({ kind: 'query' })]), [chip({ kind: 'facet' })])).toBe(true)
    expect(
      scopeChanged(recorded([chip({ prefix: undefined })]), [chip({ prefix: undefined })]),
    ).toBe(false)
  })
})
