import { embeddedFontCss, readFontUse } from './embedFonts'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Browsers refuse a canvas much past this many device pixels on a side. */
const MAX_SIDE = 8192

export type ElementToPngOptions = {
  /** Any CSS colour, painted behind the picture. Default: none, so the PNG is transparent. */
  background?: string
  /** Device pixels to a CSS pixel; 2 is sharp on a retina screen. Default 2. */
  scale?: number
  /** Elements left out of the picture, such as a tooltip. */
  skip?: (el: Element) => boolean
}

/**
 * A reference to something in this page — a mask's `url(page#id)` — made a
 * reference to the same document, which is where the id will be in the picture.
 */
function localUrls(value: string): string {
  if (!value.includes('url(')) return value
  return value.split(`${location.href.split('#')[0]}#`).join('#')
}

/** `source` copied with every computed style written into it, so it looks the same with no stylesheet. */
function cloneStyled(
  source: Element,
  skip: ((el: Element) => boolean) | undefined,
  isRoot = false,
): Element | null {
  // What is asked for is always drawn: `skip` only leaves out what is inside it.
  if (!isRoot && skip?.(source)) return null
  const copy = source.cloneNode(false) as HTMLElement | SVGElement
  const computed = getComputedStyle(source)
  copy.removeAttribute('class')
  for (const name of Array.from(computed)) {
    copy.style.setProperty(
      name,
      localUrls(computed.getPropertyValue(name)),
      computed.getPropertyPriority(name),
    )
  }
  for (const child of Array.from(source.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      copy.appendChild(child.cloneNode())
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const next = cloneStyled(child as Element, skip)
      if (next) copy.appendChild(next)
    }
  }
  return copy
}

/**
 * A picture of `node` as it looks now: its layout, colours and text, drawn at
 * `scale` times its size.
 *
 * The element is copied with its computed styles written in, wrapped in an SVG
 * `<foreignObject>` with the page's fonts inside, and drawn onto a canvas. It
 * needs no library and sends nothing anywhere, but only draws what HTML and
 * SVG can: no `<canvas>`, `<video>` or cross-origin `<img>` in it.
 */
export async function elementToPng(
  node: HTMLElement,
  { background, scale = 2, skip }: ElementToPngOptions = {},
): Promise<Blob> {
  const box = node.getBoundingClientRect()
  const width = Math.ceil(box.width)
  const height = Math.ceil(box.height)
  if (!width || !height) throw new Error('Nothing to draw: the element has no size.')
  const wanted = Number.isFinite(scale) && scale > 0 ? scale : 2
  const factor = Math.min(wanted, MAX_SIDE / Math.max(width, height))

  const copy = cloneStyled(node, skip, true) as HTMLElement
  // The root sits at the corner of the picture, however it sits on the page, and
  // is drawn whole even if it is mid-way through fading in.
  copy.style.setProperty('margin', '0')
  copy.style.setProperty('opacity', '1')
  copy.style.setProperty('transform', 'none')
  copy.style.setProperty('translate', 'none')
  // On the root, not on the canvas: the colour is read by the same engine that drew it,
  // so a `color-mix()` or a `var()` that a canvas might not parse is fine.
  if (background) copy.style.setProperty('background-color', background)

  const fonts = await embeddedFontCss(readFontUse(node))
  const svg =
    `<svg xmlns="${SVG_NS}" width="${width * factor}" height="${height * factor}" viewBox="0 0 ${width} ${height}">` +
    (fonts ? `<style><![CDATA[${fonts}]]></style>` : '') +
    `<foreignObject x="0" y="0" width="${width}" height="${height}">` +
    new XMLSerializer().serializeToString(copy) +
    `</foreignObject></svg>`

  const image = new Image()
  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('The picture could not be drawn.'))
  })
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await loaded
  // Fonts inside an image arrive after it has loaded; wait for it to be ready to paint.
  await image.decode?.().catch(() => {})

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * factor)
  canvas.height = Math.round(height * factor)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No canvas to draw on.')
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be saved.'))),
      'image/png',
    ),
  )
}
