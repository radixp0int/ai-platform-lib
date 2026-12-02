import { describe, expect, it } from 'vitest'
import { isClosedFence, mapProse } from './fences'

const shout = (prose: string) => prose.toUpperCase()

describe('mapProse', () => {
  it('maps prose and leaves a fenced block as it is', () => {
    const text = 'before\n```js\nconst a = 1\n```\nafter'
    expect(mapProse(text, shout)).toBe('BEFORE\n```js\nconst a = 1\n```\nAFTER')
  })

  it('maps text with no fence all at once, as the last chunk', () => {
    const seen: [string, boolean][] = []
    mapProse('one\ntwo', (p, last) => (seen.push([p, last]), p))
    expect(seen).toEqual([['one\ntwo', true]])
  })

  it('says which chunk is the last, so a streaming fix can skip the rest', () => {
    const seen: [string, boolean][] = []
    mapProse('a\n```\nx\n```\nb', (p, last) => (seen.push([p, last]), p))
    expect(seen).toEqual([
      ['a', false],
      ['b', true],
    ])
  })

  it('treats a fence still open at the end as running to the end', () => {
    const seen: string[] = []
    const out = mapProse('a\n```\nstill streaming', (p) => (seen.push(p), p.toUpperCase()))
    expect(out).toBe('A\n```\nstill streaming')
    expect(seen).toEqual(['a'])
  })

  it('closes only on a fence of the same character, at least as long, with nothing after it', () => {
    const text = '````\n```\n~~~~\n```` x\n````\nprose'
    expect(mapProse(text, shout)).toBe('````\n```\n~~~~\n```` x\n````\nPROSE')
  })

  it('opens on tildes as well as backticks, and on up to three spaces of indent', () => {
    expect(mapProse('~~~\ncode\n~~~\nprose', shout)).toBe('~~~\ncode\n~~~\nPROSE')
    expect(mapProse('   ```\ncode\n   ```\nprose', shout)).toBe('   ```\ncode\n   ```\nPROSE')
    expect(mapProse('    ```\nnot a fence', shout)).toBe('    ```\nNOT A FENCE')
  })

  it('does not close a fence on a shorter one', () => {
    expect(mapProse('`````\n```\nstill code', shout)).toBe('`````\n```\nstill code')
  })

  it('handles empty text', () => {
    expect(mapProse('', shout)).toBe('')
  })
})

describe('isClosedFence', () => {
  it('is true once the closing line is there', () => {
    expect(isClosedFence('```js\ncode\n```')).toBe(true)
    expect(isClosedFence('~~~\ncode\n~~~\n\n')).toBe(true)
  })

  it('is false while the block is still open', () => {
    expect(isClosedFence('```js\ncode')).toBe(false)
    expect(isClosedFence('```')).toBe(false)
  })

  it('needs a closer of the same character and at least the same length', () => {
    expect(isClosedFence('````\ncode\n```')).toBe(false)
    expect(isClosedFence('```\ncode\n~~~')).toBe(false)
    expect(isClosedFence('```\ncode\n`````')).toBe(true)
  })

  it('is false for something that is not a fence at all', () => {
    expect(isClosedFence('just\ntext')).toBe(false)
    expect(isClosedFence('')).toBe(false)
  })
})
