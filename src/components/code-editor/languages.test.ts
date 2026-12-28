import { describe, expect, it } from 'vitest'
import { findTextMatches, replaceAllText } from './find-replace/find-replace-model'
import { formatCode, languageLabels, lintCode, tokenClass, tokenizeLine } from './languages'
import type { CodeLanguage } from './types'

const kinds = (language: CodeLanguage, line: string) =>
  tokenizeLine(language, line).map((t) => [t.kind, t.text])

/** Whatever a tokenizer does, the tokens must add back up to the line. */
function expectLossless(language: CodeLanguage, line: string) {
  expect(
    tokenizeLine(language, line)
      .map((t) => t.text)
      .join(''),
  ).toBe(line)
}

describe('tokenizeLine cache', () => {
  it('hands back the same tokens for a line it has seen, so a row that did not change can skip drawing', () => {
    expect(tokenizeLine('json', '  "name": "x",')).toBe(tokenizeLine('json', '  "name": "x",'))
  })

  it('keeps languages apart: the same text is not coloured the same in each', () => {
    const line = 'key: 12'
    expect(tokenizeLine('yaml', line)).not.toBe(tokenizeLine('text', line))
    expect(kinds('yaml', line)).not.toEqual(kinds('text', line))
  })

  it('does not keep a very long line, and still answers it', () => {
    const line = `"${'x'.repeat(5_000)}"`
    const first = tokenizeLine('json', line)
    expect(first.map((t) => t.text).join('')).toBe(line)
    expect(tokenizeLine('json', line)).not.toBe(first)
  })

  it('forgets the oldest lines rather than growing without bound, and stays correct', () => {
    const kept = tokenizeLine('json', '"keep": 1')
    for (let i = 0; i < 3_000; i++) tokenizeLine('json', `"line${i}": "${'y'.repeat(600)}"`)
    // Evicted or not, the answer for the line is the same.
    expect(tokenizeLine('json', '"keep": 1')).toEqual(kept)
  })
})

describe('tokenizeLine', () => {
  describe('json', () => {
    it('tells keys from string values', () => {
      expect(kinds('json', '  "name": "Ada"')).toEqual([
        ['space', '  '],
        ['key', '"name"'],
        ['punctuation', ':'],
        ['space', ' '],
        ['string', '"Ada"'],
      ])
    })

    it('colours numbers, literals and structure', () => {
      expect(kinds('json', '[1, -2.5e3, true, null]')).toEqual([
        ['punctuation', '['],
        ['number', '1'],
        ['punctuation', ','],
        ['space', ' '],
        ['number', '-2.5e3'],
        ['punctuation', ','],
        ['space', ' '],
        ['literal', 'true'],
        ['punctuation', ','],
        ['space', ' '],
        ['literal', 'null'],
        ['punctuation', ']'],
      ])
    })

    it('marks an unknown word as invalid', () => {
      expect(kinds('json', 'nope')).toEqual([['invalid', 'nope']])
    })

    it('keeps an unterminated string as one token', () => {
      expect(kinds('json', '"open')).toEqual([['string', '"open']])
    })

    it('never drops or doubles a character', () => {
      for (const line of ['{"a": [1, 2, {"b": "\\"x\\""}]}', '  nope: "x" ,', '"a" : 1 // c', '']) {
        expectLossless('json', line)
      }
    })
  })

  describe('yaml', () => {
    it('returns nothing for an empty line and one space token for blanks', () => {
      expect(tokenizeLine('yaml', '')).toEqual([])
      expect(kinds('yaml', '   ')).toEqual([['space', '   ']])
    })

    it('treats document markers as punctuation', () => {
      expect(kinds('yaml', '---')).toEqual([['punctuation', '---']])
      expect(kinds('yaml', '...')).toEqual([['punctuation', '...']])
    })

    it('colours a comment line', () => {
      expect(kinds('yaml', '  # note')).toEqual([
        ['space', '  '],
        ['comment', '# note'],
      ])
    })

    it('splits a key from its scalar by type', () => {
      expect(kinds('yaml', 'port: 8080')).toEqual([
        ['key', 'port'],
        ['punctuation', ':'],
        ['space', ' '],
        ['number', '8080'],
      ])
      expect(kinds('yaml', 'on: yes')[3]).toEqual(['literal', 'yes'])
      expect(kinds('yaml', 'name: "Ada"')[3]).toEqual(['string', '"Ada"'])
      expect(kinds('yaml', "name: 'Ada'")[3]).toEqual(['string', "'Ada'"])
      expect(kinds('yaml', 'body: |')[3]).toEqual(['literal', '|'])
      expect(kinds('yaml', 'ref: *anchor')[3]).toEqual(['literal', '*anchor'])
      expect(kinds('yaml', 'name: plain words')[3]).toEqual(['string', 'plain words'])
    })

    it('colours list dashes', () => {
      expect(kinds('yaml', '- item')).toEqual([
        ['punctuation', '- '],
        ['string', 'item'],
      ])
      expect(kinds('yaml', '  -')).toEqual([
        ['space', '  '],
        ['punctuation', '-'],
      ])
    })

    it('starts a comment after whitespace only, and not inside quotes', () => {
      expect(kinds('yaml', 'color: #fff')).toEqual([
        ['key', 'color'],
        ['punctuation', ':'],
        ['space', ' '],
        ['comment', '#fff'],
      ])
      expect(kinds('yaml', 'url: a#b')[3]).toEqual(['string', 'a#b'])
      expect(kinds('yaml', 'q: "a # b"')[3]).toEqual(['string', '"a # b"'])
      expect(kinds('yaml', 'n: 1 # one')).toEqual([
        ['key', 'n'],
        ['punctuation', ':'],
        ['space', ' '],
        ['number', '1'],
        ['space', ' '],
        ['comment', '# one'],
      ])
    })

    it('handles a key with no value and a quoted key', () => {
      expect(kinds('yaml', 'parent:')).toEqual([
        ['key', 'parent'],
        ['punctuation', ':'],
      ])
      expect(kinds('yaml', '"a b": 1')[0]).toEqual(['key', '"a b"'])
    })

    it('keeps trailing space after a scalar', () => {
      expect(kinds('yaml', 'a: b   ')).toEqual([
        ['key', 'a'],
        ['punctuation', ':'],
        ['space', ' '],
        ['string', 'b'],
        ['space', '   '],
      ])
    })

    it('never drops or doubles a character', () => {
      for (const line of [
        'a:   b  # c',
        '  - key: "v"  ',
        '- - x',
        'x: ',
        '\tkey: 1',
        'a: "unterminated',
      ]) {
        expectLossless('yaml', line)
      }
    })
  })

  describe('csv', () => {
    it('colours cells by type', () => {
      expect(kinds('csv', 'a,1,true,"q ""x"""')).toEqual([
        ['string', 'a'],
        ['punctuation', ','],
        ['number', '1'],
        ['punctuation', ','],
        ['literal', 'true'],
        ['punctuation', ','],
        ['string', '"q ""x"""'],
      ])
    })

    it('keeps padding as space', () => {
      expect(kinds('csv', ' a , 2.5 ')).toEqual([
        ['space', ' '],
        ['string', 'a'],
        ['space', ' '],
        ['punctuation', ','],
        ['space', ' '],
        ['number', '2.5'],
        ['space', ' '],
      ])
    })

    it('copes with an unterminated quote and empty cells', () => {
      expect(kinds('csv', '"open,')).toEqual([['string', '"open,']])
      expect(kinds('csv', ',,')).toEqual([
        ['punctuation', ','],
        ['punctuation', ','],
      ])
    })

    it('never drops or doubles a character', () => {
      for (const line of ['a,"b,c",  d  ,', '"x""y",.5,-3e2,NULL', '']) {
        expectLossless('csv', line)
      }
    })
  })

  describe('html', () => {
    it('splits a tag into name, attributes and quoted values', () => {
      expect(kinds('html', '<a href="x" hidden>')).toEqual([
        ['punctuation', '<'],
        ['literal', 'a'],
        ['space', ' '],
        ['key', 'href'],
        ['punctuation', '='],
        ['string', '"x"'],
        ['space', ' '],
        ['key', 'hidden'],
        ['punctuation', '>'],
      ])
    })

    it('handles closing and self-closing tags', () => {
      expect(kinds('html', '</p>')).toEqual([
        ['punctuation', '</'],
        ['literal', 'p'],
        ['punctuation', '>'],
      ])
      // A bare slash stays with the tag name; the line still adds back up.
      const br = tokenizeLine('html', '<br/>')
      expect(br[0]).toEqual({ kind: 'punctuation', text: '<' })
      expect(br.at(-1)).toEqual({ kind: 'punctuation', text: '>' })
      expectLossless('html', '<br/>')
    })

    it('colours comments and doctype as comments', () => {
      expect(kinds('html', '<!-- hi --> after')[0]).toEqual(['comment', '<!-- hi -->'])
      expect(kinds('html', '<!-- open')).toEqual([['comment', '<!-- open']])
      expect(kinds('html', '<!DOCTYPE html>')).toEqual([['comment', '<!DOCTYPE html>']])
    })

    it('colours text and entities', () => {
      expect(kinds('html', 'a &amp; b &#169; &#xA9; c')).toEqual([
        ['plain', 'a '],
        ['literal', '&amp;'],
        ['plain', ' b '],
        ['literal', '&#169;'],
        ['space', ' '],
        ['literal', '&#xA9;'],
        ['plain', ' c'],
      ])
      expect(kinds('html', '   ')).toEqual([['space', '   ']])
      expect(kinds('html', 'a & b')[1]).toEqual(['plain', '& b'])
    })

    it('keeps a > inside a quoted attribute value', () => {
      expect(kinds('html', '<a title="a>b">x')[5]).toEqual(['string', '"a>b"'])
    })

    it('keeps the line whole when a tag is malformed', () => {
      expectLossless('html', '<a "x')
      expectLossless('html', "<a b='c")
    })

    it('never drops or doubles a character', () => {
      for (const line of [
        '<div class="a b" id=x>text &lt; more</div>',
        '<!-- c --><p>x</p><!-- d',
        '<input disabled/>',
        '<a href="unterminated',
        '  <b>  ',
      ]) {
        expectLossless('html', line)
      }
    })
  })

  describe('text', () => {
    it('returns the line as one plain token, or nothing for an empty line', () => {
      expect(kinds('text', 'just words')).toEqual([['plain', 'just words']])
      expect(tokenizeLine('text', '')).toEqual([])
    })
  })
})

describe('lintCode', () => {
  describe('json', () => {
    it('accepts valid JSON and empty-object documents', () => {
      expect(lintCode('json', '{"a": [1, 2]}')).toBeNull()
      expect(lintCode('json', '[]')).toBeNull()
    })

    it('reports a 1-based line and column and a capitalised message', () => {
      const d = lintCode('json', '{\n  "a": 1,\n  nope\n}')
      expect(d).not.toBeNull()
      expect(d!.line).toBeGreaterThanOrEqual(1)
      expect(d!.column).toBeGreaterThanOrEqual(1)
      expect(d!.message[0]).toBe(d!.message[0].toUpperCase())
      expect(d!.message).not.toMatch(/position \d+/)
    })

    it('reports an empty document', () => {
      expect(lintCode('json', '')).not.toBeNull()
    })
  })

  describe('yaml', () => {
    it('accepts a clean document', () => {
      expect(lintCode('yaml', 'a: 1\nb:\n  - x\n  - "y"\n')).toBeNull()
    })

    it('reports a tab used for indentation', () => {
      expect(lintCode('yaml', 'a:\n\tb: 1')).toEqual({
        line: 2,
        column: 1,
        message: 'Tabs can’t be used for indentation',
      })
      expect(lintCode('yaml', 'a:\n  \tb: 1')?.column).toBe(3)
    })

    it('reports an unterminated quoted string at its column', () => {
      expect(lintCode('yaml', 'a: 1\nb: "open')).toEqual({
        line: 2,
        column: 4,
        message: 'Unterminated quoted string',
      })
      expect(lintCode('yaml', "b: 'open")?.message).toBe('Unterminated quoted string')
    })
  })

  describe('csv', () => {
    it('accepts quoted fields, doubled quotes and fields that span lines', () => {
      expect(lintCode('csv', 'a,b\n"x ""y""","line\nbreak"\n')).toBeNull()
      expect(lintCode('csv', '')).toBeNull()
    })

    it('reports an unterminated quoted field where it opened', () => {
      expect(lintCode('csv', 'a,b\n1,"open\nstill')).toEqual({
        line: 2,
        column: 3,
        message: 'Unterminated quoted field',
      })
    })

    it('reports text after a closing quote', () => {
      expect(lintCode('csv', '"a"b')).toEqual({
        line: 1,
        column: 4,
        message: 'Unexpected character after closing quote',
      })
    })

    it('reports a quote in the middle of a field', () => {
      expect(lintCode('csv', 'ab"c"')).toEqual({
        line: 1,
        column: 3,
        message: 'Quote must start a field',
      })
    })

    it('counts lines across CRLF and a quoted line break', () => {
      expect(lintCode('csv', 'a\r\n"x\r\ny"z')?.line).toBe(3)
    })
  })

  describe('html', () => {
    it('accepts well-formed markup, comments and raw-text elements', () => {
      expect(
        lintCode('html', '<!-- c --><div class="a">x > y</div>\n<script>if (a < b) {}</script>'),
      ).toBeNull()
      expect(lintCode('html', '<br/><pre>a</pre><textarea/>')).toBeNull()
      expect(lintCode('html', '')).toBeNull()
    })

    it('reports an unterminated comment', () => {
      expect(lintCode('html', 'ok\n<!-- never closed')).toEqual({
        line: 2,
        column: 1,
        message: 'Unterminated comment',
      })
    })

    it('reports an unterminated tag and attribute value', () => {
      expect(lintCode('html', '<div')?.message).toBe('Unterminated tag')
      expect(lintCode('html', '<a href="x>')?.message).toBe('Unterminated attribute value')
    })

    it('reports a raw-text element with no closing tag', () => {
      expect(lintCode('html', 'a\n  <script>let x')).toEqual({
        line: 2,
        column: 3,
        message: 'Missing closing script tag',
      })
      expect(lintCode('html', '<STYLE>a')?.message).toBe('Missing closing style tag')
    })

    it('tracks the position across lines inside a raw-text element', () => {
      expect(lintCode('html', '<pre>\n\n</pre>\n<div')).toEqual({
        line: 4,
        column: 1,
        message: 'Unterminated tag',
      })
    })
  })

  it('has nothing to say about plain text', () => {
    expect(lintCode('text', '{{ anything')).toBeNull()
  })
})

describe('findTextMatches', () => {
  it('keeps offsets on the original text past a letter that lowercases to two', () => {
    const source = 'İİ name: foo (FOO) a+b'
    expect(replaceAllText(source, findTextMatches(source, 'foo'), 'bar')).toBe(
      'İİ name: bar (bar) a+b',
    )
    expect(findTextMatches(source, 'a+b').map((m) => m.start)).toEqual([source.indexOf('a+b')])
    expect(findTextMatches(source, '(').map((m) => m.start)).toEqual([source.indexOf('(')])
  })
})

describe('formatCode', () => {
  it('keeps every JSON number, string and repeated key as written', () => {
    expect(formatCode('json', '{"id":9007199254740993,"id":1.50,"s":"a\\/b {[,:]} \\" c"}')).toBe(
      '{\n  "id": 9007199254740993,\n  "id": 1.50,\n  "s": "a\\/b {[,:]} \\" c"\n}',
    )
    expect(formatCode('json', ' { "a" : [ ] , "b" : { } , "c" : null } ')).toBe(
      '{\n  "a": [],\n  "b": {},\n  "c": null\n}',
    )
  })

  describe('json', () => {
    it('re-indents, and honours the indent', () => {
      expect(formatCode('json', '{"a":[1,2]}')).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}')
      expect(formatCode('json', '{"a":1}', 4)).toBe('{\n    "a": 1\n}')
    })

    it('hands back invalid JSON as it came', () => {
      expect(formatCode('json', '{nope')).toBe('{nope')
    })
  })

  describe('csv', () => {
    it('re-quotes only what needs it', () => {
      expect(formatCode('csv', 'a, b ,"c"\n"x,y",1,"say ""hi"""')).toBe(
        'a," b ",c\n"x,y",1,"say ""hi"""',
      )
    })

    it('keeps a trailing newline and quotes line breaks', () => {
      expect(formatCode('csv', 'a,"b\nc"\n')).toBe('a,"b\nc"\n')
    })

    it('returns invalid CSV and an empty document as they came', () => {
      expect(formatCode('csv', '"open')).toBe('"open')
      expect(formatCode('csv', '')).toBe('')
    })
  })

  describe('html', () => {
    it('indents block elements and keeps inline runs together', () => {
      expect(
        formatCode('html', '<div><p>Hello <b>big</b> world</p><ul><li>a</li></ul></div>'),
      ).toBe('<div>\n  <p>Hello <b>big</b> world</p>\n  <ul>\n    <li>a</li>\n  </ul>\n</div>')
    })

    it('honours the indent width and a trailing newline', () => {
      expect(formatCode('html', '<div><p>x</p></div>\n', 4)).toBe('<div>\n    <p>x</p>\n</div>\n')
    })

    it('keeps raw-text elements byte for byte', () => {
      const out = formatCode('html', '<div><pre>  a\n    b</pre><script>\n  x()\n</script></div>')
      expect(out).toContain('<pre>  a\n    b</pre>')
      expect(out).toContain('<script>\n  x()\n</script>')
    })

    it('keeps comments and void elements in the inline run around block elements', () => {
      expect(formatCode('html', '<div><p>a</p><!-- c --><br><p>b</p></div>')).toBe(
        '<div>\n  <p>a</p>\n  <!-- c --><br>\n  <p>b</p>\n</div>',
      )
    })

    it('keeps a short element with inline content on one line', () => {
      expect(formatCode('html', '<div><!-- c --><br><img src="a"></div>')).toBe(
        '<div><!-- c --><br><img src="a"></div>',
      )
    })

    it('breaks an element whose content passes 100 characters onto its own lines', () => {
      const long = 'x'.repeat(120)
      expect(formatCode('html', `<div><p>${long}</p></div>`)).toBe(
        `<div>\n  <p>\n    ${long}\n  </p>\n</div>`,
      )
    })

    it('hands back invalid markup as it came', () => {
      expect(formatCode('html', '<div')).toBe('<div')
      expect(formatCode('html', '<div><!-- open')).toBe('<div><!-- open')
    })
  })

  it('leaves yaml and plain text alone', () => {
    expect(formatCode('yaml', 'a:    1')).toBe('a:    1')
    expect(formatCode('text', ' x ')).toBe(' x ')
  })
})

describe('languageLabels and tokenClass', () => {
  it('has a label for every language', () => {
    expect(Object.keys(languageLabels).sort()).toEqual(['csv', 'html', 'json', 'text', 'yaml'])
    expect(languageLabels.text).toBe('Plain text')
  })

  it('has a class for every token kind, with no weight change', () => {
    for (const [kind, cls] of Object.entries(tokenClass)) {
      expect(cls, kind).not.toMatch(/\bfont-(bold|semibold|medium)\b/)
    }
    expect(tokenClass.space).toBe('')
  })
})
