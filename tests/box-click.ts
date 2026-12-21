import { expect, type Locator, type Page } from '@playwright/test'

/** A way into a box that is not the input: the padding just inside one edge of the border. */
export type BoxEdge = 'top' | 'bottom' | 'left' | 'right'

/** How far inside the edge to press: past the 1px border, in the padding. */
const INSET = 3

/**
 * Presses the mouse inside `box` next to one of its edges, the way a person
 * aims for "the field" rather than for the text in it, and returns where.
 *
 * Focus is taken off the page first, so a pass proves this press put it in the
 * field and not that it was already there.
 */
export async function pressBoxEdge(page: Page, box: Locator, edge: BoxEdge) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  const rect = await box.boundingBox()
  if (!rect) throw new Error('The box is not on the page.')
  const point = {
    top: { x: rect.x + rect.width / 2, y: rect.y + INSET },
    bottom: { x: rect.x + rect.width / 2, y: rect.y + rect.height - INSET },
    left: { x: rect.x + INSET, y: rect.y + rect.height / 2 },
    right: { x: rect.x + rect.width - INSET, y: rect.y + rect.height / 2 },
  }[edge]
  await page.mouse.click(point.x, point.y)
  return point
}

/**
 * A press just inside each edge in `edges` puts focus in `input`, which the box
 * (`input`'s parent unless one is given) draws its border around.
 */
export async function expectEdgesFocusInput(
  page: Page,
  input: Locator,
  edges: BoxEdge[] = ['top', 'bottom', 'left'],
  box: Locator = input.locator('xpath=..'),
) {
  for (const edge of edges) {
    await pressBoxEdge(page, box, edge)
    await expect(input, `a press at the ${edge} edge of the box`).toBeFocused()
  }
}
