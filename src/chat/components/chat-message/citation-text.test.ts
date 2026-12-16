import { describe, expect, it } from 'vitest'
import type { Source } from '../../engine/types'
import { withCitations, withoutCitations } from './citation-text'

const sources: Source[] = [
  { id: 1, title: 'Refund policy', markdown: '', url: 'https://example.com/refunds.pdf' },
  { id: 2, title: 'Queue guide', markdown: '' },
]
const strip = (text: string) => withoutCitations(text, sources)

describe('withoutCitations', () => {
  it('takes a marker out with the space it leaves behind', () => {
    expect(strip('Keep one person on it [1].')).toBe('Keep one person on it.')
    expect(strip('It varies [2], so compare.')).toBe('It varies, so compare.')
    expect(strip('Triage [1] matters.')).toBe('Triage matters.')
  })

  it('takes a run of markers out together', () => {
    expect(strip('Both agree [1][2].')).toBe('Both agree.')
    expect(strip('Both agree [1], [2].')).toBe('Both agree.')
  })

  it('leaves lines that open with a marker tidy', () => {
    expect(strip('[1] First.\n  [2] Second.')).toBe('First.\n  Second.')
    expect(strip('- [1] item')).toBe('- item')
  })

  it('leaves brackets that are not citations', () => {
    expect(strip('As written [sic], see [9] and [1](https://example.com).')).toBe(
      'As written [sic], see [9] and [1](https://example.com).',
    )
  })

  it('leaves code alone', () => {
    const text = 'Read `rows[1]` first [1].\n\n```js\nconst a = rows[2]\n```'
    expect(strip(text)).toBe('Read `rows[1]` first.\n\n```js\nconst a = rows[2]\n```')
  })

  it('leaves the answer as it is without sources', () => {
    expect(withoutCitations('A [1].', [])).toBe('A [1].')
  })
})

describe('withCitations', () => {
  it('lists the sources under the answer, with a link where there is one', () => {
    expect(withCitations('Yes [1].\n', sources, 'Sources:')).toBe(
      'Yes [1].\n\nSources:\n[1] Refund policy - https://example.com/refunds.pdf\n[2] Queue guide',
    )
  })
})
