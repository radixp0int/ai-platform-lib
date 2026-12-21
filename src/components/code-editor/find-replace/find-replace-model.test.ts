import { describe, expect, it } from 'vitest'
import { findTextMatches, replaceAllText, splitSearchParts } from './find-replace-model'

describe('findTextMatches', () => {
  it('finds nothing for an empty query or an empty text', () => {
    expect(findTextMatches('abc', '')).toEqual([])
    expect(findTextMatches('', 'a')).toEqual([])
  })

  it('ignores case and reports where each match is', () => {
    expect(findTextMatches('Cat\ncat and CAT', 'cat')).toEqual([
      { start: 0, end: 3, line: 1, column: 0 },
      { start: 4, end: 7, line: 2, column: 0 },
      { start: 12, end: 15, line: 2, column: 8 },
    ])
  })

  it('does not let one match overlap the next', () => {
    expect(findTextMatches('aaa', 'aa')).toHaveLength(1)
    expect(findTextMatches('aaaa', 'aa')).toHaveLength(2)
  })

  it('finds a match that ends the text', () => {
    expect(findTextMatches('xyz', 'yz')).toEqual([{ start: 1, end: 3, line: 1, column: 1 }])
  })

  it('finds nothing when the query is longer than the text', () => {
    expect(findTextMatches('ab', 'abc')).toEqual([])
  })
})

describe('findTextMatches line and column', () => {
  it('counts lines and columns across several matches on and between lines', () => {
    const text = 'ab ab\n\n  ab\nxab'
    expect(findTextMatches(text, 'ab').map(({ line, column }) => [line, column])).toEqual([
      [1, 0],
      [1, 3],
      [3, 2],
      [4, 1],
    ])
  })

  it('agrees with splitting the text up to each match, on a long document', () => {
    const text = Array.from({ length: 400 }, (_, i) => `"k${i}": "v",${i % 7 ? '' : '\n'}`).join(
      '\n',
    )
    const slow = (source: string, query: string) =>
      findTextMatches(source, query).map((match) => {
        const before = source.slice(0, match.start).split('\n')
        return { ...match, line: before.length, column: before[before.length - 1].length }
      })
    expect(findTextMatches(text, '"')).toEqual(slow(text, '"'))
    expect(findTextMatches(text, 'V')).toEqual(slow(text, 'V'))
  })

  it('stays quick on a long single line with thousands of matches', () => {
    const text = '"a",'.repeat(50_000)
    const started = performance.now()
    expect(findTextMatches(text, '"')).toHaveLength(100_000)
    // Quadratic on this input takes minutes; linear takes milliseconds.
    expect(performance.now() - started).toBeLessThan(2_000)
  })
})

describe('replaceAllText', () => {
  it('replaces every match, whatever the length of the replacement', () => {
    const source = 'cat, Cat, CAT'
    const matches = findTextMatches(source, 'cat')
    expect(replaceAllText(source, matches, 'dog')).toBe('dog, dog, dog')
    expect(replaceAllText(source, matches, 'x')).toBe('x, x, x')
    expect(replaceAllText(source, matches, 'elephant')).toBe('elephant, elephant, elephant')
    expect(replaceAllText(source, matches, '')).toBe(', , ')
  })

  it('replaces many matches in order, and a replacement that contains the query is not searched again', () => {
    const text = 'a-a-a'
    expect(replaceAllText(text, findTextMatches(text, 'a'), 'aa')).toBe('aa-aa-aa')
  })

  it('leaves the text alone when there are no matches', () => {
    expect(replaceAllText('abc', [], 'x')).toBe('abc')
  })
})

describe('splitSearchParts', () => {
  const parts = [
    { text: 'say ', kind: 'plain' },
    { text: 'hello', kind: 'string' },
    { text: ' world', kind: 'plain' },
  ]

  it('passes the parts through without a query', () => {
    expect(splitSearchParts(parts, '')).toEqual(
      parts.map((source) => ({ source, text: source.text, matchStart: null })),
    )
  })

  it('passes the parts through when nothing matches', () => {
    const out = splitSearchParts(parts, 'zzz')
    expect(out).toHaveLength(3)
    expect(out.every((p) => p.matchStart === null)).toBe(true)
  })

  it('cuts a part where a match begins and ends, keeping the part’s own metadata and the match’s offset in the whole text', () => {
    const out = splitSearchParts(parts, 'lo')
    expect(out.map((p) => [p.text, p.matchStart, p.source.kind])).toEqual([
      ['say ', null, 'plain'],
      ['hel', null, 'string'],
      ['lo', 7, 'string'],
      [' world', null, 'plain'],
    ])
  })

  it('splits a match that spans several parts, and tags each piece with where the match began', () => {
    const out = splitSearchParts(parts, 'y hel')
    expect(out.map((p) => [p.text, p.matchStart])).toEqual([
      ['sa', null],
      ['y ', 2],
      ['hel', 2],
      ['lo', null],
      [' world', null],
    ])
    expect(out.map((p) => p.text).join('')).toBe('say hello world')
  })

  it('marks every occurrence, ignoring case', () => {
    const out = splitSearchParts([{ text: 'Aa aA' }], 'a')
    expect(out.filter((p) => p.matchStart !== null).map((p) => p.matchStart)).toEqual([0, 1, 3, 4])
  })
})
