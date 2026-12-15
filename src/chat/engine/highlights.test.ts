import { describe, expect, it } from 'vitest'
import {
  citationPreview,
  markRanges,
  plainExcerpt,
  previewDescription,
  rangesForReference,
  sourceHighlights,
} from './highlights'
import type { Highlight, Source } from './types'

const section = (idx: number, start: number, end: number) => ({ idx, start, end })
const group = (referenceNumber: number, ...sections: ReturnType<typeof section>[]): Highlight => ({
  referenceNumber,
  sections,
})

describe('rangesForReference', () => {
  it('is empty with no highlights, no reference or no matching group', () => {
    expect(rangesForReference(undefined, 1, 50)).toEqual([])
    expect(rangesForReference([group(1, section(1, 0, 5))], null, 50)).toEqual([])
    expect(rangesForReference([group(2, section(1, 0, 5))], 1, 50)).toEqual([])
  })

  it('clamps to the text, drops empties, sorts and removes overlaps', () => {
    const found = rangesForReference(
      [group(1, section(1, 30, 80), section(2, 0, 10), section(3, 5, 12), section(4, 20, 20))],
      1,
      50,
    )
    expect(found).toEqual([
      { start: 0, end: 10 },
      { start: 30, end: 50 },
    ])
  })
})

describe('markRanges', () => {
  it('wraps each range from the original offsets, so later ones do not drift', () => {
    expect(
      markRanges('abcdefghij', [
        { start: 1, end: 3 },
        { start: 6, end: 8 },
      ]),
    ).toBe('a<mark data-hl="true">bc</mark>def<mark data-hl="true">gh</mark>ij')
  })

  it('returns the text untouched without ranges, and skips a straggler that overlaps', () => {
    expect(markRanges('abc', [])).toBe('abc')
    expect(
      markRanges('abcdef', [
        { start: 0, end: 4 },
        { start: 2, end: 5 },
      ]),
    ).toBe('<mark data-hl="true">abcd</mark>ef')
  })
})

describe('sourceHighlights', () => {
  const sources: Source[] = [
    { id: 1, title: 'Policy', markdown: 'First reply within 4 hours. Escalate after 8.' },
  ]

  it('finds each phrase, numbers the sections and groups them by source', () => {
    const found = sourceHighlights(sources, [
      { referenceNumber: 1, phrase: 'within 4 hours' },
      { referenceNumber: 1, phrase: 'Escalate' },
    ])
    expect(found).toEqual([
      { referenceNumber: 1, sections: [section(1, 12, 26), section(2, 28, 36)] },
    ])
  })

  it('skips a phrase that is not there and a source that does not exist', () => {
    expect(
      sourceHighlights(sources, [
        { referenceNumber: 1, phrase: 'nowhere' },
        { referenceNumber: 9, phrase: 'First' },
      ]),
    ).toEqual([])
  })
})

describe('plainExcerpt', () => {
  it('strips markdown to one readable line, even from a cut slice', () => {
    expect(
      plainExcerpt('## Heading\n- **bold** item with [a link](http://x) and `code`\n> quoted'),
    ).toBe('Heading · bold item with a link and code quoted')
    expect(plainExcerpt('```js\nignored\n```\nafter')).toBe('after')
    expect(plainExcerpt('| a | b |\n| --- | --- |\n| 1 | 2 |')).toBe('· a · b · · 1 · 2 ·')
    expect(plainExcerpt('half **bold')).toBe('half bold')
  })
})

describe('citationPreview', () => {
  const source: Source = {
    id: 1,
    title: 'Policy',
    url: 'https://example.com/policy.pdf',
    markdown: '# Policy\n\nFirst reply within 4 hours. The report puts the median at 2h 48m.',
  }

  it('quotes the highlighted passages, counting those it leaves out', () => {
    const start = source.markdown.indexOf('First')
    const preview = citationPreview(
      source,
      [
        group(
          1,
          section(1, start, start + 27),
          section(2, start + 28, start + 40),
          section(3, start + 41, start + 50),
          section(4, start + 51, start + 60),
        ),
      ],
      180,
    )
    expect(preview.passages[0]).toBe('First reply within 4 hours.')
    expect(preview.passages.length + preview.more).toBe(4)
    expect(preview.url).toBe(source.url)
    expect(preview.lead).toBeUndefined()
  })

  it('falls back to the opening, without the title line it would repeat', () => {
    const preview = citationPreview(source, undefined)
    expect(preview.passages).toEqual([])
    expect(preview.lead?.startsWith('First reply')).toBe(true)
    expect(preview.lead).not.toContain('# Policy')
  })

  it('cuts a long passage at a word, with an ellipsis', () => {
    const long: Source = { id: 1, title: 'Long', markdown: 'word '.repeat(80) }
    const preview = citationPreview(long, undefined, 50)
    expect(preview.lead!.endsWith('…')).toBe(true)
    expect(preview.lead!.length).toBeLessThanOrEqual(91)
  })

  it('describes itself in one line for a screen reader', () => {
    expect(previewDescription(citationPreview(source, undefined))).toMatch(/^Policy\. First reply/)
    expect(previewDescription({ sourceId: 1, title: 'T', passages: ['a', 'b'], more: 0 })).toBe(
      'T. a b',
    )
    expect(previewDescription({ sourceId: 1, title: 'T', passages: [], more: 0 })).toBe('T. ')
  })
})
