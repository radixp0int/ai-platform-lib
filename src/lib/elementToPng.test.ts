import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { elementToPng } from './elementToPng'
import { embeddedFontCss } from './embedFonts'

// What the page's fonts come to is `embedFonts`' business, tested there.
vi.mock('./embedFonts', () => ({
  readFontUse: vi.fn(() => ({ faces: new Map(), chars: new Set() })),
  embeddedFontCss: vi.fn(async () => ''),
}))

/** jsdom draws nothing: an image that loads on cue, and a canvas that records what it is given. */
class FakeImage {
  static made: FakeImage[] = []
  static fail = false
  static decode: (() => Promise<void>) | undefined = () => Promise.resolve()
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  decode = FakeImage.decode
  src = ''
  constructor() {
    FakeImage.made.push(this)
    // The source is set after the handlers, so settle once they are in place.
    queueMicrotask(() =>
      queueMicrotask(() => (FakeImage.fail ? this.onerror?.() : this.onload?.())),
    )
  }
}

const canvases: { width: number; height: number; drawImage: ReturnType<typeof vi.fn> }[] = []
let hasContext = true
let blobMade = true

beforeEach(() => {
  FakeImage.made = []
  FakeImage.fail = false
  FakeImage.decode = () => Promise.resolve()
  canvases.length = 0
  hasContext = true
  blobMade = true
  vi.stubGlobal('Image', FakeImage)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    if (!hasContext) return null
    const drawImage = vi.fn()
    canvases.push({ width: this.width, height: this.height, drawImage })
    return { drawImage } as unknown as CanvasRenderingContext2D
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback, type) =>
    callback(blobMade ? new Blob(['png'], { type }) : null),
  )
  vi.mocked(embeddedFontCss).mockClear().mockResolvedValue('')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

/** An element that lays out at `width` by `height`, which jsdom will not do. */
function sized(html: string, width = 100, height = 50): HTMLElement {
  document.body.innerHTML = html
  const node = document.body.firstElementChild as HTMLElement
  vi.spyOn(node, 'getBoundingClientRect').mockReturnValue({ width, height } as DOMRect)
  return node
}

/** The SVG the image was given, as text. */
const svg = () => {
  const src = FakeImage.made.at(-1)!.src
  return decodeURIComponent(src.slice(src.indexOf(',') + 1))
}

/**
 * The styled copy that was serialised for the picture. Read it, not the text:
 * jsdom writes a style attribute out in a way no browser does.
 */
async function copyOf(node: HTMLElement, options?: Parameters<typeof elementToPng>[1]) {
  const spy = vi.spyOn(XMLSerializer.prototype, 'serializeToString')
  await elementToPng(node, options)
  return spy.mock.calls.at(-1)![0] as HTMLElement
}

describe('elementToPng', () => {
  it('refuses an element with no size, which would be an empty picture', async () => {
    // jsdom lays nothing out, so every box is 0 by 0.
    await expect(elementToPng(document.createElement('div'))).rejects.toThrow(/no size/)
  })

  it('draws the element onto a canvas at twice its size, and hands back a PNG', async () => {
    const node = sized('<div class="card"><p>Hello</p></div>')
    const png = await elementToPng(node)
    expect(png.type).toBe('image/png')
    expect(canvases[0]).toMatchObject({ width: 200, height: 100 })
    expect(canvases[0].drawImage).toHaveBeenCalledWith(FakeImage.made[0], 0, 0, 200, 100)
    const text = svg()
    expect(text).toContain('viewBox="0 0 100 50"')
    expect(text).toContain('width="200"')
    expect(text).toContain('<foreignObject')
    expect(text).toContain('Hello')
    // Styles are written in, so the class that carried them is not needed.
    expect(text).not.toContain('class="card"')
  })

  it('rounds a fractional box up, so nothing is cut off', async () => {
    await elementToPng(sized('<div>x</div>', 100.2, 50.6))
    expect(canvases[0]).toMatchObject({ width: 202, height: 102 })
    expect(svg()).toContain('viewBox="0 0 101 51"')
  })

  it('draws at the scale it is given', async () => {
    await elementToPng(sized('<div>x</div>'), { scale: 1 })
    expect(canvases[0]).toMatchObject({ width: 100, height: 50 })
    await elementToPng(sized('<div>x</div>'), { scale: 3 })
    expect(canvases[1]).toMatchObject({ width: 300, height: 150 })
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'falls back to 2 for a scale of %s',
    async (scale) => {
      await elementToPng(sized('<div>x</div>'), { scale })
      expect(canvases[0]).toMatchObject({ width: 200, height: 100 })
    },
  )

  it('keeps a very large picture within what a canvas can hold', async () => {
    await elementToPng(sized('<div>x</div>', 10_000, 100))
    expect(canvases[0].width).toBeLessThanOrEqual(8192)
    expect(canvases[0].height).toBe(Math.round(100 * (8192 / 10_000)))
  })

  it('paints the background on the element, and none when it is not given one', async () => {
    const painted = await copyOf(sized('<div>x</div>'), { background: 'rgb(1, 2, 3)' })
    expect(painted.style.getPropertyValue('background-color')).toBe('rgb(1, 2, 3)')
    const bare = await copyOf(sized('<div>x</div>'))
    expect(bare.style.getPropertyValue('background-color')).not.toBe('rgb(1, 2, 3)')
  })

  it('sits the element at the corner, whole, however it sat on the page', async () => {
    const node = sized('<div style="margin: 12px; opacity: 0.2; transform: scale(2)">x</div>')
    const copy = await copyOf(node)
    expect(parseFloat(copy.style.getPropertyValue('margin'))).toBe(0)
    expect(copy.style.getPropertyValue('opacity')).toBe('1')
    expect(copy.style.getPropertyValue('transform')).toBe('none')
    expect(copy.style.getPropertyValue('translate')).toBe('none')
  })

  it('leaves out what is skipped, and what is inside it, but never the element asked for', async () => {
    const node = sized('<div data-skip><p>kept</p><i data-skip>gone<b>inner</b></i></div>')
    await elementToPng(node, { skip: (el) => el.hasAttribute('data-skip') })
    expect(svg()).toContain('kept')
    expect(svg()).not.toContain('gone')
    expect(svg()).not.toContain('inner')
  })

  it('keeps text, and drops comments', async () => {
    await elementToPng(sized('<div>one<!-- note --><span>two</span></div>'))
    expect(svg()).toContain('one')
    expect(svg()).toContain('two')
    expect(svg()).not.toContain('note')
  })

  it('points a reference to this page at the picture itself, where its target will be', async () => {
    const page = location.href.split('#')[0]
    const node = sized(`<div><span style="background-image: url(${page}#gap)">x</span></div>`)
    const copy = await copyOf(node)
    const image = copy.querySelector('span')!.style.getPropertyValue('background-image')
    expect(image).toMatch(/url\(["']?#gap["']?\)/)
    expect(image).not.toContain(page)
  })

  it('carries the fonts in with the picture, when there are any', async () => {
    vi.mocked(embeddedFontCss).mockResolvedValue('@font-face{font-family:"x"}')
    await elementToPng(sized('<div>x</div>'))
    expect(svg()).toContain('<style><![CDATA[@font-face{font-family:"x"}]]></style>')
    vi.mocked(embeddedFontCss).mockResolvedValue('')
    await elementToPng(sized('<div>x</div>'))
    expect(svg()).not.toContain('<style>')
  })

  it('waits for the image to be ready to paint, and carries on if it cannot say', async () => {
    const decode = vi.fn(() => Promise.reject(new Error('no')))
    FakeImage.decode = decode
    await expect(elementToPng(sized('<div>x</div>'))).resolves.toBeInstanceOf(Blob)
    expect(decode).toHaveBeenCalled()
    FakeImage.decode = undefined
    await expect(elementToPng(sized('<div>x</div>'))).resolves.toBeInstanceOf(Blob)
  })

  it('says so when the picture will not load', async () => {
    FakeImage.fail = true
    await expect(elementToPng(sized('<div>x</div>'))).rejects.toThrow(/could not be drawn/)
  })

  it('says so when there is no canvas to draw on', async () => {
    hasContext = false
    await expect(elementToPng(sized('<div>x</div>'))).rejects.toThrow(/No canvas/)
  })

  it('says so when the canvas gives no file', async () => {
    blobMade = false
    await expect(elementToPng(sized('<div>x</div>'))).rejects.toThrow(/could not be saved/)
  })
})
