import { describe, expect, it } from 'vitest'
import { completionFor, matchSuggestions } from './match'

const pool = (...texts: string[]) => texts.map((text) => ({ text }))
const texts = (list: { text: string }[]) => list.map((s) => s.text)

describe('matchSuggestions', () => {
  it('finds nothing for an empty or blank draft', () => {
    expect(matchSuggestions(pool('Renewal'), '', 5)).toEqual([])
    expect(matchSuggestions(pool('Renewal'), '   ', 5)).toEqual([])
  })

  it('ranks the ones the draft begins first, then word starts, then anywhere', () => {
    const out = matchSuggestions(
      pool('Contract renewal', 'Renewal terms', 'Prerenewal check'),
      'renewal',
      5,
    )
    expect(texts(out)).toEqual(['Renewal terms', 'Contract renewal', 'Prerenewal check'])
  })

  it('ignores case, and keeps the pool’s order among equals', () => {
    const out = matchSuggestions(pool('Budget B', 'budget a'), 'BUD', 5)
    expect(texts(out)).toEqual(['Budget B', 'budget a'])
  })

  it('drops what is identical to the draft, and repeats', () => {
    const out = matchSuggestions(pool('Budget', 'Budget plan', 'budget plan'), 'budget', 5)
    expect(texts(out)).toEqual(['Budget plan'])
  })

  it('leaves out what does not contain the draft, and stops at the limit', () => {
    const out = matchSuggestions(pool('a one', 'a two', 'a three', 'b'), 'a', 2)
    expect(texts(out)).toEqual(['a one', 'a two'])
  })
})

describe('completionFor', () => {
  it('gives the rest of the text after the draft', () => {
    expect(completionFor('Renewal terms', 'Ren')).toBe('ewal terms')
    expect(completionFor('Renewal terms', 'ren')).toBe('ewal terms')
  })

  it('gives nothing when the text does not begin with the draft', () => {
    expect(completionFor('Renewal', 'new')).toBe('')
  })

  it('gives nothing without text or a draft, or for a multi-line draft', () => {
    expect(completionFor(undefined, 'a')).toBe('')
    expect(completionFor('abc', '')).toBe('')
    expect(completionFor('abc', 'a\nb')).toBe('')
  })
})
