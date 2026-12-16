import { describe, expect, it } from 'vitest'
import { draftCases } from './evaluation-data'

describe('reference-based evaluation drafts', () => {
  it('preserves the reference facts as expected answers and removes blank lines', () => {
    const drafts = draftCases(
      '  Expense policy  ',
      '  Receipts must be submitted within 30 days.\n\n Flights under six hours are economy class. \r\n',
    )
    expect(drafts.map((draft) => draft.expected)).toEqual([
      'Receipts must be submitted within 30 days.',
      'Flights under six hours are economy class.',
    ])
    for (const draft of drafts) {
      expect(draft.question).toContain('Expense policy')
      expect(draft.question).toMatch(/\?$/)
      expect(draft.criterion).toMatch(/reference/)
    }
  })

  it.each(['', '   ', '\n \r\n\t'])(
    'produces no cases for an empty reference (%j)',
    (reference) => {
      expect(draftCases('Policy', reference)).toEqual([])
    },
  )

  it('caps a batch at ten facts without changing their order', () => {
    const facts = Array.from({ length: 12 }, (_, index) => `Rule ${index + 1} is required.`)
    const drafts = draftCases('Handbook', facts.join('\n'))
    expect(drafts).toHaveLength(10)
    expect(drafts.map((draft) => draft.expected)).toEqual(facts.slice(0, 10))
  })

  it('gives separate cases separate identities, including repeated generations', () => {
    const first = draftCases('Policy', 'Receipts are required.\nReceipts are required.')
    const second = draftCases('Policy', 'Receipts are required.')
    expect(new Set([...first, ...second].map((draft) => draft.id)).size).toBe(3)
  })

  it('also accepts reference facts without a recognized linking verb', () => {
    const [draft] = draftCases('Handbook', 'Submit receipts before the end of the month.')
    expect(draft.expected).toBe('Submit receipts before the end of the month.')
    expect(draft.question).toContain('Handbook')
    expect(draft.question).not.toMatch(/undefined|null/)
  })
})
