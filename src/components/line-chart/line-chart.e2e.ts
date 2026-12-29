import { expect, test } from '../../../tests/story'

test.describe('LineChart', () => {
  test('is named by its label, and Tab and the arrows read it', async ({ story, page }) => {
    await story.open('components-line-chart--default')
    const plot = page.getByRole('group', { name: 'Questions per day, 1,284 in all' })
    await page.keyboard.press('Tab')
    await expect(plot).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[aria-live="polite"]')).not.toBeEmpty()
  })

  test('pointing at it reads out the label and each series', async ({ story, page }) => {
    await story.open('components-line-chart--several-series')
    const plot = (await page.locator('[aria-roledescription="chart"]').last().boundingBox())!
    await page.mouse.move(plot.x + plot.width - 2, plot.y + plot.height / 2)
    const readout = page.locator('[data-tooltip]')
    await expect(readout).toContainText('Nov 15')
    await expect(readout).toContainText('Grounded')
    await expect(readout).toContainText('94%')
    await page.mouse.move(0, 0)
    await expect(readout).toHaveCount(0)
  })

  test('draws one path per series, differing by dash', async ({ story }) => {
    const root = await story.open('components-line-chart--several-series')
    const lines = root.locator('path[data-series]')
    await expect(lines).toHaveCount(3)
    await expect(lines.nth(1)).toHaveAttribute('stroke-dasharray', '7 4')
  })

  test('the strip under it moves the part it shows', async ({ story, page }) => {
    const root = await story.open('components-line-chart--zoomable')
    const window = root.getByRole('slider', { name: 'Range shown' })
    await expect(root.getByRole('button', { name: '7d' })).toHaveAttribute('aria-pressed', 'true')
    const before = (await window.boundingBox())!
    // Dragged left by the middle of the strip's window.
    await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
    await page.mouse.down()
    await page.mouse.move(before.x - 120, before.y + before.height / 2, { steps: 5 })
    await page.mouse.up()
    // Polled: the new place is drawn a frame after the pointer lets go.
    await expect.poll(async () => (await window.boundingBox())!.x).toBeLessThan(before.x - 60)
    await expect(root.getByRole('button', { name: '7d' })).toHaveAttribute('aria-pressed', 'false')
    await root.getByRole('button', { name: '24h' }).click()
    await expect(window).toHaveAttribute('aria-valuenow', '99')
    expect(story.errors).toEqual([])
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-line-chart--empty')
    const empty = page.getByRole('group', { name: 'Questions per day, 1,284 in all' })
    await expect(empty).toHaveText('No data to show')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})

test.describe('Filling its parent', () => {
  test('takes the tile’s height, less its padding', async ({ story, page }) => {
    await story.open('components-line-chart--fill')
    const tile = page.locator('[data-tile]')
    const chart = tile.locator('[data-chart]')
    const inner = () =>
      tile.evaluate((el) => el.clientHeight - parseFloat(getComputedStyle(el).paddingTop) * 2)
    const height = async () => (await chart.boundingBox())!.height
    // Polled: the first frame can land before the story has settled its layout.
    await expect
      .poll(async () => Math.abs((await height()) - (await inner())))
      .toBeLessThanOrEqual(1)
    // Grown taller, it follows. A style rule, not the tile's own style, so it
    // holds if Storybook draws the story again.
    await page.addStyleTag({ content: '[data-tile] { height: 400px !important }' })
    await expect.poll(inner).toBeGreaterThan(300)
    await expect
      .poll(async () => Math.abs((await height()) - (await inner())))
      .toBeLessThanOrEqual(1)
  })
})
