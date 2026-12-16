import { SHIPPED_HIGHLIGHTS, SHIPPED_PALETTES } from '../src/lib/settings/appearance'
import { expect, test, type StoryGlobals } from './story'

// Colour contrast in every palette a viewer can pick, in light and dark, read
// from the built CSS (`npm run test:contrast`). The accessibility panel sees the
// text a story draws; this measures the colour pairs brand.css promises, in each
// palette. WCAG 2.1: 4.5 to 1 for text (1.4.3), 3 to 1 for controls and marks
// (1.4.11). A palette added to SHIPPED_PALETTES is measured with no change here.

/** `bg` lists what is painted behind the foreground, from the bottom up. */
type Pair = { name: string; fg: string; bg: string[]; bar: number }

const TEXT = 4.5
const MARK = 3

/** Chart slots that are under 3 to 1 on white by design: a chart that uses them
 *  also says each value in words (brand.css, "Chart series"). They are held
 *  near where they are, so that they cannot get any paler. */
const PALE_IN_LIGHT = [2, 3, 4, 5]
const PALE_BAR = 2

const token = (name: string) => `var(--${name})`

const CANVAS = { name: 'canvas', bg: [token('canvas')] }
const PANEL = { name: 'panel', bg: [token('canvas'), token('panel')] }
const PANEL_SOLID = { name: 'panel-solid', bg: [token('panel-solid')] }

function pairsFor(mode: 'light' | 'dark'): Pair[] {
  const pairs: Pair[] = []
  const add = (fg: string, on: string, bg: string[], bar: number) =>
    pairs.push({ name: `${fg} on ${on}`, fg: token(fg), bg, bar })

  for (const fg of ['ink-strong', 'ink', 'ink-soft', 'brand-fg', 'accent-fg'])
    for (const surface of [CANVAS, PANEL, PANEL_SOLID]) add(fg, surface.name, surface.bg, TEXT)

  // Text on a solid fill.
  for (const fill of ['brand-solid', 'accent', 'bubble', 'action', 'notify', 'marker'])
    add(`on-${fill}`, fill, [token('panel-solid'), token(fill)], TEXT)

  for (const surface of [CANVAS, PANEL, PANEL_SOLID])
    add('chip-fg', `chip over ${surface.name}`, [...surface.bg, token('chip')], TEXT)
  add('success-fg', 'success-surface', [token('success-surface')], TEXT)
  add('caution', 'caution-surface', [token('caution-surface')], TEXT)
  add('syntax-string', 'code-block', [token('panel-solid'), token('code-block')], TEXT)

  // The title band, at the lighter end of its gradient (glass-band.ts).
  const band =
    mode === 'light'
      ? 'color-mix(in srgb, var(--brand-600) var(--glass-band-lift-light, 18%), var(--brand-900))'
      : 'color-mix(in srgb, var(--brand-500) var(--glass-band-lift-dark, 4%), var(--panel-solid))'
  pairs.push({ name: 'white on title band', fg: '#ffffff', bg: [band], bar: TEXT })
  for (const fg of ['brand-100', 'brand-200', 'on-brand-attention'])
    add(fg, 'title band', [band], TEXT)

  // Controls and marks.
  for (const surface of [CANVAS, PANEL_SOLID])
    for (const fg of ['focus-ring', 'brand-solid', 'action', 'accent'])
      add(fg, surface.name, surface.bg, MARK)
  add('success', PANEL_SOLID.name, PANEL_SOLID.bg, MARK)
  for (const edge of ['done', 'active', 'pending', 'skipped'])
    add(`workflow-edge-${edge}`, PANEL_SOLID.name, PANEL_SOLID.bg, MARK)
  for (let slot = 1; slot <= 10; slot++) {
    const pale = mode === 'light' && PALE_IN_LIGHT.includes(slot)
    add(`series-${slot}`, PANEL_SOLID.name, PANEL_SOLID.bg, pale ? PALE_BAR : MARK)
  }
  return pairs
}

/** The wash behind a cited passage, as `.highlight-wash` mixes it (chat.css). */
const WASH = 'color-mix(in oklab, var(--highlight) var(--highlight-strength, 25%), transparent)'

const HIGHLIGHT_PAIRS: Pair[] = [CANVAS, PANEL_SOLID].map((surface) => ({
  name: `ink-strong on highlight over ${surface.name}`,
  fg: token('ink-strong'),
  bg: [...surface.bg, WASH],
  bar: TEXT,
}))

/** Runs in the page: each pair's ratio, with the browser resolving the colours. */
function measure({ pairs, highlightPairs, highlights }: Measured) {
  const html = document.documentElement
  const probe = document.body.appendChild(document.createElement('span'))
  // Reduced motion leaves every element a very short transition (tokens.css),
  // and a colour read while one runs is the colour from before.
  probe.style.setProperty('transition', 'none', 'important')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const paint = canvas.getContext('2d', { willReadFrequently: true })!

  const resolve = (colour: string) => {
    // A token that is not defined would be read as the inherited text colour.
    for (const [, name] of colour.matchAll(/var\((--[\w-]+)\)/g))
      if (!getComputedStyle(html).getPropertyValue(name!).trim())
        throw new Error(`${name} is not defined`)
    probe.style.color = ''
    probe.style.color = colour
    if (!probe.style.color) throw new Error(`not a colour: ${colour}`)
    return getComputedStyle(probe).color
  }

  /** Paints the layers over white and reads the pixel, so alpha is composited. */
  const luminance = (layers: string[]) => {
    for (const layer of ['#ffffff', ...layers]) {
      paint.fillStyle = layer
      paint.fillRect(0, 0, 1, 1)
    }
    const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3).map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }

  const ratio = ({ name, fg, bg, bar }: Pair) => {
    const under = bg.map(resolve)
    const [light, dark] = [luminance([...under, resolve(fg)]), luminance(under)].sort(
      (a, b) => b - a,
    )
    return { name, bar, ratio: (light! + 0.05) / (dark! + 0.05) }
  }

  const found = pairs.map(ratio)
  const chosen = [...html.classList].filter((name) => name.startsWith('chat-highlight-'))
  html.classList.remove(...chosen)
  for (const highlight of highlights) {
    html.classList.add(`chat-highlight-${highlight}`)
    for (const pair of highlightPairs)
      found.push(ratio({ ...pair, name: `${pair.name} (${highlight})` }))
    html.classList.remove(`chat-highlight-${highlight}`)
  }
  html.classList.add(...chosen)
  probe.remove()
  return found
}

type Measured = { pairs: Pair[]; highlightPairs: Pair[]; highlights: string[] }

for (const palette of SHIPPED_PALETTES) {
  for (const mode of ['light', 'dark'] as const) {
    test(`${palette.label}, ${mode}: every colour pair meets its bar`, async ({ story, page }) => {
      await story.open('primitives-button--playground', {
        mode,
        palette: palette.id as StoryGlobals['palette'],
      })
      await expect(page.locator('html')).toHaveClass(new RegExp(`chat-theme-${palette.id}\\b`))
      const pairs = pairsFor(mode)
      const highlights = SHIPPED_HIGHLIGHTS.map((highlight) => highlight.id)
      const found = await page.evaluate(measure, {
        pairs,
        highlightPairs: HIGHLIGHT_PAIRS,
        highlights,
      })
      expect(found).toHaveLength(pairs.length + HIGHLIGHT_PAIRS.length * highlights.length)
      expect(
        found
          .filter((pair) => pair.ratio < pair.bar)
          .map((pair) => `${pair.name}: ${pair.ratio.toFixed(2)}, needs ${pair.bar}`),
      ).toEqual([])
    })
  }
}
