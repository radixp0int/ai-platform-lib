/**
 * The web fonts a picture of the page needs, as `@font-face` rules with the
 * font files inside them.
 *
 * A DOM drawn into an image (see `elementToPng`) is cut off from the page: it
 * sees none of the page's fonts, so its text would fall back to the system
 * font. The way across is to carry the fonts in with it, as data URLs.
 */

/** What a picture's text is set in: the faces, per family, and every character it uses. */
export type FontUse = {
  /** Lower-case family → the `weight|style` pairs set in it. */
  faces: Map<string, Set<string>>
  chars: Set<number>
}

/** One `@font-face` rule, read. */
export type ParsedFace = {
  text: string
  family: string
  weight: [number, number]
  italic: boolean
  /** The `unicode-range` as written; none means every character. */
  range?: string
  src?: { url: string; format?: string }
}

const CSS_STRING = `(?:"([^"]*)"|'([^']*)')`

const unquote = (s: string) => s.trim().replace(/^["']|["']$/g, '')

/** `font-family: "Nunito Sans", system-ui` → `['nunito sans', 'system-ui']`. */
export function familiesOf(fontFamily: string): string[] {
  return fontFamily
    .split(',')
    .map((f) => unquote(f).toLowerCase())
    .filter(Boolean)
}

const weightOf = (raw: string | undefined): number => {
  const n = parseInt(raw ?? '', 10)
  if (Number.isFinite(n)) return n
  return raw?.trim() === 'bold' ? 700 : 400
}

/** The faces and characters the text under `root` is set in. */
export function readFontUse(root: Element): FontUse {
  const use: FontUse = { faces: new Map(), chars: new Set() }
  const visit = (el: Element) => {
    const text = [...el.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent ?? '')
      .join('')
    if (text.trim()) {
      const cs = getComputedStyle(el)
      const face = `${weightOf(cs.fontWeight)}|${/^(italic|oblique)/.test(cs.fontStyle) ? 'italic' : 'normal'}`
      for (const family of familiesOf(cs.fontFamily)) {
        const set = use.faces.get(family) ?? new Set<string>()
        set.add(face)
        use.faces.set(family, set)
      }
      for (const char of text) use.chars.add(char.codePointAt(0)!)
    }
    for (const child of el.children) visit(child)
  }
  visit(root)
  return use
}

/** Reads one `@font-face { … }` rule, or `null` if it isn't one this can use. */
export function parseFace(text: string): ParsedFace | null {
  const family = new RegExp(`font-family:\\s*(?:${CSS_STRING}|([^;}]+))`).exec(text)
  if (!family) return null
  const name = (family[1] ?? family[2] ?? family[3] ?? '').trim().toLowerCase()
  const weight = /font-weight:\s*([\w]+)(?:\s+(\d+))?/.exec(text)
  const lo = weightOf(weight?.[1])
  const hi = weight?.[2] ? weightOf(weight[2]) : lo
  const style = /font-style:\s*(\w+)/.exec(text)?.[1] ?? 'normal'
  const range = /unicode-range:\s*([^;}]+)/.exec(text)?.[1]?.trim()
  const src = new RegExp(
    `url\\(\\s*(?:${CSS_STRING}|([^)]*?))\\s*\\)(?:\\s*format\\(\\s*${CSS_STRING}\\s*\\))?`,
  ).exec(text)
  return {
    text,
    family: name,
    weight: [lo, hi],
    italic: style === 'italic' || style === 'oblique',
    range,
    src: src
      ? { url: (src[1] ?? src[2] ?? src[3] ?? '').trim(), format: src[4] ?? src[5] }
      : undefined,
  }
}

/** Whether any character in `chars` falls in a `unicode-range` (`U+0000-00FF, U+0131, U+4??`). */
export function rangeCovers(range: string | undefined, chars: ReadonlySet<number>): boolean {
  if (!range) return true
  for (const token of range.split(',')) {
    const t = token.trim().replace(/^u\+/i, '')
    let lo: number
    let hi: number
    if (t.includes('?')) {
      lo = parseInt(t.replaceAll('?', '0'), 16)
      hi = parseInt(t.replaceAll('?', 'f'), 16)
    } else if (t.includes('-')) {
      const [a, b] = t.split('-')
      lo = parseInt(a, 16)
      hi = parseInt(b, 16)
    } else {
      lo = hi = parseInt(t, 16)
    }
    if (Number.isNaN(lo) || Number.isNaN(hi)) continue
    for (const c of chars) if (c >= lo && c <= hi) return true
  }
  return false
}

/** The faces among `faces` that the text in `use` is set in, and needs a character of. */
export function facesFor<T extends ParsedFace>(faces: readonly T[], use: FontUse): T[] {
  return faces.filter((face) => {
    const set = use.faces.get(face.family)
    if (!set || !face.src) return false
    const style = face.italic ? 'italic' : 'normal'
    const used = [...set].some((pair) => {
      const [weight, s] = pair.split('|')
      return s === style && +weight >= face.weight[0] && +weight <= face.weight[1]
    })
    return used && rangeCovers(face.range, use.chars)
  })
}

const FACE_RULE = /@font-face\s*{[^}]*}/g

/** Every `@font-face` rule's text in the page's stylesheets, with where it came from. */
async function pageFaces(): Promise<{ text: string; base: string }[]> {
  const found: { text: string; base: string }[] = []
  const fromRules = (rules: CSSRuleList, base: string) => {
    for (const rule of Array.from(rules)) {
      // By its text, not `instanceof CSSFontFaceRule`: not every engine names that class.
      if (rule.cssText.trimStart().startsWith('@font-face'))
        found.push({ text: rule.cssText, base })
      else if ('cssRules' in rule) fromRules((rule as CSSGroupingRule).cssRules, base)
    }
  }
  for (const sheet of Array.from(document.styleSheets)) {
    const base = sheet.href ?? document.baseURI
    try {
      fromRules(sheet.cssRules, base)
    } catch {
      // A stylesheet from another origin (Google Fonts) hides its rules; read it as text.
      if (!sheet.href) continue
      try {
        const css = await (await fetch(sheet.href)).text()
        for (const match of css.match(FACE_RULE) ?? []) found.push({ text: match, base })
      } catch {
        // Unreachable: its text falls back to the system font.
      }
    }
  }
  return found
}

const files = new Map<string, Promise<string | null>>()

/** A file as a data URL, remembered: the same face is wanted again by the next picture. */
function dataUrl(url: string): Promise<string | null> {
  let file = files.get(url)
  if (!file) {
    file = fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
          }),
      )
      .catch(() => null)
    files.set(url, file)
  }
  return file
}

/**
 * The `@font-face` rules for the faces and characters in `use`, each with its
 * font file as a data URL. A face that can't be fetched is left out, so the
 * worst a failure costs is the system font for that text.
 */
export async function embeddedFontCss(use: FontUse): Promise<string> {
  const parsed: (ParsedFace & { base: string })[] = []
  for (const { text, base } of await pageFaces()) {
    const face = parseFace(text)
    if (face) parsed.push({ ...face, base })
  }
  const rules = await Promise.all(
    facesFor(parsed, use).map(async (face) => {
      const url = new URL(face.src!.url, face.base).href
      const data = await dataUrl(url)
      if (!data) return ''
      const format = face.src!.format ? ` format("${face.src!.format}")` : ''
      const [lo, hi] = face.weight
      return (
        `@font-face{font-family:"${face.family}";font-style:${face.italic ? 'italic' : 'normal'};` +
        `font-weight:${lo === hi ? lo : `${lo} ${hi}`};src:url(${data})${format};` +
        `${face.range ? `unicode-range:${face.range};` : ''}}`
      )
    }),
  )
  return rules.join('')
}
