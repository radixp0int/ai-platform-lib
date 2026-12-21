import { describe, expect, it } from 'vitest'
import { failsPattern } from './pattern'

describe('failsPattern', () => {
  it('needs the whole value to match, not a part of it', () => {
    expect(failsPattern('ABC', '[A-Z]{3}')).toBe(false)
    expect(failsPattern('ABCD', '[A-Z]{3}')).toBe(true)
    expect(failsPattern('xABC', '[A-Z]{3}')).toBe(true)
    expect(failsPattern('AB', '[A-Z]{3}')).toBe(true)
  })

  it('holds a pattern with alternatives to the whole value as well', () => {
    // Without the group around it, `^a|b$` would accept "a-anything" and "anything-b".
    expect(failsPattern('a', 'a|b')).toBe(false)
    expect(failsPattern('b', 'a|b')).toBe(false)
    expect(failsPattern('ab', 'a|b')).toBe(true)
    expect(failsPattern('a-and-more', 'a|b')).toBe(true)
  })

  it('never fails an empty value, which is what `required` is for', () => {
    expect(failsPattern('', '[A-Z]{3}')).toBe(false)
  })

  it('ignores a pattern that is not a valid expression, as HTML does', () => {
    expect(failsPattern('anything', '(')).toBe(false)
    expect(failsPattern('anything', '[')).toBe(false)
  })

  it('reads the pattern as a unicode set, as the browser does for an input', () => {
    expect(failsPattern('naïve', '\\p{L}+')).toBe(false)
    expect(failsPattern('na1ve', '\\p{L}+')).toBe(true)
    // A lone hyphen at the end of a class is not valid in this mode, so the pattern is ignored.
    expect(failsPattern('a b', '[\\w-]+')).toBe(false)
  })
})
