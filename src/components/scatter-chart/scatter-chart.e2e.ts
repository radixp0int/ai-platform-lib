import { expect, test } from '../../../tests/story'

test.describe('ScatterChart', () => {
  test('draws a dot a point, each named with both values under the pointer', async ({
    story,
    page,
  }) => {
    await story.open('components-scatterchart--scatter')
    await expect(page.locator('[data-point]')).toHaveCount(8)
    await page.locator('[data-point="Claims"]').hover()
    await expect(page.locator('[data-tooltip]')).toContainText('3.8 h')
    await expect(page.locator('[data-tooltip]')).toContainText('81%')
  })

  test('keeps the tooltip inside the chart at its edges', async ({ story, page }) => {
    await story.open('components-scatterchart--scatter')
    await page.locator('[data-point="Underwriting"]').hover()
    const tip = await page.locator('[data-tooltip]').boundingBox()
    const chart = await page.locator('[data-chart="scatter"]').boundingBox()
    expect(tip!.x + tip!.width).toBeLessThanOrEqual(chart!.x + chart!.width + 1)
  })

  test('keys three series and steps their points from the keyboard', async ({ story, page }) => {
    await story.open('components-scatterchart--three-series')
    await expect(page.getByRole('listitem')).toHaveText(['Large', 'Medium', 'Small'])
    await page.getByRole('group').focus()
    await page.keyboard.press('Home')
    await expect(page.locator('[aria-live]')).toContainText('Small')
    await expect(page.locator('[aria-live]')).toContainText('150')
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-scatterchart--empty')
    const empty = page.getByRole('group', {
      name: 'Satisfaction falls as the first reply takes longer',
    })
    await expect(empty).toHaveText('No data to show')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})

test.describe('Filling its parent', () => {
  test('takes the tile’s height, less its padding', async ({ story, page }) => {
    await story.open('components-scatterchart--fill')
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
