import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  embeddedFontCss,
  facesFor,
  familiesOf,
  parseFace,
  rangeCovers,
  readFontUse,
  type FontUse,
} from './embedFonts'

const GOOGLE = `@font-face {
  font-family: 'Nunito Sans';
  font-style: normal;
  font-weight: 600;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/nunitosans/v1/latin-600.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153;
}`

const use = (faces: Record<string, string[]>, text: string): FontUse => ({
  faces: new Map(Object.entries(faces).map(([family, set]) => [family, new Set(set)])),
  chars: new Set([...text].map((c) => c.codePointAt(0)!)),
})

describe('familiesOf', () => {
  it('lower-cases a stack and drops its quotes', () => {
    expect(familiesOf('"Nunito Sans", ui-sans-serif, system-ui')).toEqual([
      'nunito sans',
      'ui-sans-serif',
      'system-ui',
    ])
  })
})

describe('parseFace', () => {
  it('reads a Google Fonts rule', () => {
    expect(parseFace(GOOGLE)).toMatchObject({
      family: 'nunito sans',
      weight: [600, 600],
      italic: false,
      range: 'U+0000-00FF, U+0131, U+0152-0153',
      src: { url: 'https://fonts.gstatic.com/s/nunitosans/v1/latin-600.woff2', format: 'woff2' },
    })
  })

  it('reads the rule as the browser writes it back, quotes and all', () => {
    const face = parseFace(
      '@font-face { font-family: "Inter"; font-style: italic; font-weight: 100 900; src: url("./inter.woff2") format("woff2"); }',
    )
    expect(face).toMatchObject({
      family: 'inter',
      italic: true,
      weight: [100, 900],
      src: { url: './inter.woff2', format: 'woff2' },
    })
    expect(face?.range).toBeUndefined()
  })

  it('takes the first file of several, and a bare url', () => {
    const face = parseFace(
      '@font-face { font-family: X; src: url(a.woff2) format("woff2"), url(a.woff) format("woff"); }',
    )
    expect(face?.src).toEqual({ url: 'a.woff2', format: 'woff2' })
  })

  it('has no file for a rule that names a local font', () => {
    expect(parseFace('@font-face { font-family: X; src: local(Arial); }')?.src).toBeUndefined()
  })
})

describe('parseFace, the less usual ways to write a rule', () => {
  it('has nothing for a rule that names no family', () => {
    expect(parseFace('@font-face{src:url(a.woff2)}')).toBeNull()
  })

  it('reads a bold or normal weight written as a word, and a missing one as normal', () => {
    const rule = (weight: string) => `@font-face{font-family:X;${weight}src:url(a.woff2)}`
    expect(parseFace(rule('font-weight:bold;'))?.weight).toEqual([700, 700])
    expect(parseFace(rule('font-weight:normal;'))?.weight).toEqual([400, 400])
    expect(parseFace(rule(''))?.weight).toEqual([400, 400])
  })

  it('reads an unquoted family, and a file and format in either kind of quote', () => {
    const plain = parseFace('@font-face{font-family:Open Sans;src:url(a.woff2)}')
    expect(plain?.family).toBe('open sans')
    const double = parseFace('@font-face{font-family:"A B";src:url("a b.woff2") format("woff2")}')
    expect(double).toMatchObject({ family: 'a b', src: { url: 'a b.woff2', format: 'woff2' } })
    const single = parseFace("@font-face{font-family:'A B';src:url('a.woff') format('woff')}")
    expect(single).toMatchObject({ family: 'a b', src: { url: 'a.woff', format: 'woff' } })
  })
})

describe('rangeCovers', () => {
  const chars = (s: string) => new Set([...s].map((c) => c.codePointAt(0)!))

  it('covers everything when there is no range', () => {
    expect(rangeCovers(undefined, chars('a'))).toBe(true)
  })

  it('skips a token that is not a code point, and goes on to the next', () => {
    expect(rangeCovers('U+zz, U+41', new Set([0x41]))).toBe(true)
    expect(rangeCovers('U+zz-qq', new Set([0x41]))).toBe(false)
  })

  it('finds a character in a span, a single code point and a wildcard', () => {
    expect(rangeCovers('U+0000-00FF', chars('a'))).toBe(true)
    expect(rangeCovers('U+0131', chars('ı'))).toBe(true)
    expect(rangeCovers('U+4??', chars('ǰ'))).toBe(false)
    expect(rangeCovers('U+4??', chars('Ѐ'))).toBe(true)
  })

  it('is no use to text with nothing in range', () => {
    expect(rangeCovers('U+0400-04FF', chars('Errors'))).toBe(false)
  })
})

describe('facesFor', () => {
  const latin = { ...parseFace(GOOGLE)!, base: 'x' }
  const cyrillic = {
    ...parseFace(GOOGLE.replace('U+0000-00FF, U+0131, U+0152-0153', 'U+0400-045F'))!,
    base: 'x',
  }
  const bold = { ...parseFace(GOOGLE.replace('600', '700'))!, base: 'x' }

  it('keeps the faces the text is set in, for the characters it uses', () => {
    const text = use({ 'nunito sans': ['600|normal'] }, 'Errors')
    expect(facesFor([latin, cyrillic, bold], text)).toEqual([latin])
  })

  it('leaves out a family the text is not set in', () => {
    expect(facesFor([latin], use({ 'system-ui': ['600|normal'] }, 'Errors'))).toEqual([])
  })

  it('takes a variable face for any weight in its span', () => {
    const variable = {
      ...parseFace(GOOGLE.replace('font-weight: 600', 'font-weight: 200 900'))!,
      base: 'x',
    }
    expect(variable.weight).toEqual([200, 900])
    expect(facesFor([variable], use({ 'nunito sans': ['500|normal'] }, 'a'))).toEqual([variable])
  })

  it('does not take an upright face for italic text', () => {
    expect(facesFor([latin], use({ 'nunito sans': ['600|italic'] }, 'a'))).toEqual([])
  })
})

describe('readFontUse', () => {
  it('lists the faces and characters of the text under an element', () => {
    document.body.innerHTML =
      '<div style="font-family: \'Nunito Sans\', serif; font-weight: 700"><span>Hi</span><span style="font-style: italic">there</span></div>'
    const found = readFontUse(document.body)
    expect(found.faces.get('nunito sans')).toEqual(new Set(['700|normal', '700|italic']))
    expect(found.chars.has('H'.codePointAt(0)!)).toBe(true)
    expect(found.chars.has('Z'.codePointAt(0)!)).toBe(false)
  })
})

/** A response the way `fetch` gives one, for a font file or a stylesheet. */
const ok = (body: string) => ({
  ok: true,
  text: async () => body,
  blob: async () => new Blob([body]),
})

const FACE = (family: string, url: string, extra = '') =>
  `@font-face{font-family:"${family}";font-weight:400;src:url(${url}) format("woff2");${extra}}`

/** What `embeddedFontCss` wrote for one font file, as the data URL the file becomes. */
const dataFor = (body: string) => `data:application/octet-stream;base64,${btoa(body)}`

describe('embeddedFontCss', () => {
  afterEach(() => {
    document.head.innerHTML = ''
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('writes each face the text needs, with its file inside, read from the page’s own styles', async () => {
    document.head.innerHTML = `<style>${FACE('Own Sans', '/fonts/own-400.woff2', 'unicode-range:U+0000-00FF;')}</style>`
    const fetcher = vi.fn(async () => ok('own-file'))
    vi.stubGlobal('fetch', fetcher)
    const css = await embeddedFontCss(use({ 'own sans': ['400|normal'] }, 'abc'))
    // A file named in a sheet is found beside the page.
    expect(fetcher).toHaveBeenCalledWith(new URL('/fonts/own-400.woff2', document.baseURI).href)
    expect(css).toContain('font-family:"own sans"')
    expect(css).toContain('font-weight:400')
    expect(css).toContain(`src:url(${dataFor('own-file')}) format("woff2")`)
    // Written back as the engine reads it: U+0000-00FF may come back as U+0-FF.
    expect(css).toMatch(/unicode-range:U\+0+-0*FF;/)
  })

  it('writes a variable face’s whole span of weights', async () => {
    document.head.innerHTML =
      '<style>@font-face{font-family:"Var Sans";font-weight:200 900;font-style:italic;src:url(/fonts/var-span.woff2)}</style>'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ok('v')),
    )
    const css = await embeddedFontCss(use({ 'var sans': ['500|italic'] }, 'a'))
    expect(css).toContain('font-weight:200 900')
    expect(css).toContain('font-style:italic')
    expect(css).not.toContain('format(')
  })

  it('fetches nothing for a face the text is not set in, or has no character of', async () => {
    document.head.innerHTML = `<style>${FACE('Idle Sans', '/fonts/idle.woff2')}${FACE('Greek Sans', '/fonts/greek.woff2', 'unicode-range:U+0370-03FF;')}</style>`
    const fetcher = vi.fn(async () => ok('x'))
    vi.stubGlobal('fetch', fetcher)
    expect(await embeddedFontCss(use({ 'other sans': ['400|normal'] }, 'abc'))).toBe('')
    expect(await embeddedFontCss(use({ 'greek sans': ['400|normal'] }, 'abc'))).toBe('')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('finds a face inside a media rule', async () => {
    document.head.innerHTML = `<style>@media screen { ${FACE('Media Sans', '/fonts/media.woff2')} }</style>`
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ok('m')),
    )
    expect(await embeddedFontCss(use({ 'media sans': ['400|normal'] }, 'a'))).toContain(
      'font-family:"media sans"',
    )
  })

  it('reads a stylesheet from another origin as text, where the browser hides its rules', async () => {
    const sheet = {
      href: 'https://fonts.test/css2?family=Far+Sans',
      get cssRules(): CSSRuleList {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }
    vi.spyOn(document, 'styleSheets', 'get').mockReturnValue([sheet] as unknown as StyleSheetList)
    const fetcher = vi.fn(async (url: string) =>
      url.endsWith('.woff2')
        ? ok('far-file')
        : ok(
            `${FACE('Far Sans', 'https://fonts.test/far-400.woff2')}\n${FACE('Far Sans', 'https://fonts.test/far-900.woff2').replace('400', '900')}`,
          ),
    )
    vi.stubGlobal('fetch', fetcher)
    const css = await embeddedFontCss(use({ 'far sans': ['400|normal'] }, 'a'))
    expect(fetcher).toHaveBeenCalledWith('https://fonts.test/css2?family=Far+Sans')
    expect(fetcher).toHaveBeenCalledWith('https://fonts.test/far-400.woff2')
    // Only the weight in use.
    expect(fetcher).not.toHaveBeenCalledWith('https://fonts.test/far-900.woff2')
    expect(css).toContain(dataFor('far-file'))
  })

  it('skips what it cannot read: a hidden sheet with no address, or one that will not load', async () => {
    const hidden = {
      href: null,
      get cssRules(): CSSRuleList {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }
    const down = {
      href: 'https://down.test/fonts.css',
      get cssRules(): CSSRuleList {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }
    vi.spyOn(document, 'styleSheets', 'get').mockReturnValue([
      hidden,
      down,
    ] as unknown as StyleSheetList)
    const fetcher = vi.fn(async () => Promise.reject(new Error('offline')))
    vi.stubGlobal('fetch', fetcher)
    expect(await embeddedFontCss(use({ 'far sans': ['400|normal'] }, 'a'))).toBe('')
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('leaves a face out when its file will not come, so the text only falls back', async () => {
    document.head.innerHTML = `<style>${FACE('Gone Sans', '/fonts/gone-404.woff2')}${FACE('Down Sans', '/fonts/down.woff2')}</style>`
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('gone') ? { ok: false, status: 404 } : Promise.reject(new Error('offline')),
      ),
    )
    const css = await embeddedFontCss(
      use({ 'gone sans': ['400|normal'], 'down sans': ['400|normal'] }, 'a'),
    )
    expect(css).toBe('')
  })

  it('does not fetch the same file twice for two pictures', async () => {
    document.head.innerHTML = `<style>${FACE('Once Sans', '/fonts/once.woff2')}</style>`
    const fetcher = vi.fn(async () => ok('once'))
    vi.stubGlobal('fetch', fetcher)
    const want = use({ 'once sans': ['400|normal'] }, 'a')
    await embeddedFontCss(want)
    await embeddedFontCss(want)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('passes over rules that are not faces, and faces with no family', async () => {
    document.head.innerHTML = `<style>p{margin:0}@font-face{src:url(/fonts/nameless.woff2)}${FACE('Mixed Sans', '/fonts/mixed.woff2')}</style>`
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ok('mixed')),
    )
    const css = await embeddedFontCss(use({ 'mixed sans': ['400|normal'] }, 'a'))
    expect(css).toContain('font-family:"mixed sans"')
    expect(css.match(/@font-face/g)).toHaveLength(1)
  })

  it('finds nothing in another origin’s stylesheet that has no faces', async () => {
    const sheet = {
      href: 'https://plain.test/site.css',
      get cssRules(): CSSRuleList {
        throw new DOMException('Blocked', 'SecurityError')
      },
    }
    vi.spyOn(document, 'styleSheets', 'get').mockReturnValue([sheet] as unknown as StyleSheetList)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ok('body { color: red }')),
    )
    expect(await embeddedFontCss(use({ 'far sans': ['400|normal'] }, 'a'))).toBe('')
  })
})
