import { expect, test } from '../../../tests/story'

test.describe('PieChart', () => {
  test('is a chart named by its label, with a key of amounts and shares', async ({
    story,
    page,
  }) => {
    await story.open('components-piechart--pie')
    await expect(page.getByRole('group', { name: 'Tickets by channel' })).toBeVisible()
    await expect(page.getByRole('listitem').first()).toHaveText(/Email\s*46\s*46%/)
  })

  test('describes the slice under the pointer', async ({ story, page }) => {
    await story.open('components-piechart--pie')
    // Email is the first 46% clockwise from the top, so its middle is just right of centre.
    await page
      .getByRole('group', { name: 'Tickets by channel' })
      .hover({ position: { x: 134, y: 78 } })
    await expect(page.locator('[data-tooltip]')).toContainText('46 tickets · 46%')
  })

  test('folds the parts past six into Other', async ({ story, page }) => {
    await story.open('components-piechart--folded')
    await expect(page.locator('[data-slice]')).toHaveCount(6)
    await expect(page.getByRole('listitem').last()).toHaveText(/Other\s*47/)
  })

  test('a donut writes its total in the middle, and keys step its slices', async ({
    story,
    page,
  }) => {
    await story.open('components-piechart--donut')
    await expect(page.getByText('100', { exact: true })).toBeVisible()
    await page.getByRole('group').focus()
    await page.keyboard.press('End')
    await expect(page.locator('[aria-live]')).toContainText('Phone')
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-piechart--empty')
    const empty = page.getByRole('group', { name: 'Tickets by channel' })
    await expect(empty).toHaveText('No data to show')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})

test.describe('Filling its parent', () => {
  test('draws the biggest pie the tile holds beside its key', async ({ story, page }) => {
    await story.open('components-piechart--fill')
    const tile = page.locator('[data-tile]')
    const pie = page.getByRole('group', { name: 'Tickets by channel' })
    const inner = () =>
      tile.evaluate((el) => el.clientHeight - parseFloat(getComputedStyle(el).paddingTop) * 2)
    expect(Math.abs((await pie.boundingBox())!.height - (await inner()))).toBeLessThanOrEqual(1)
    await expect(page.locator('[data-chart="pie"]')).toHaveCSS('flex-direction', 'row')
    // A style rule, not the tile's own style, so it holds if Storybook draws the story again.
    await page.addStyleTag({ content: '[data-tile] { height: 200px !important }' })
    await expect.poll(inner).toBeLessThan(200)
    await expect
      .poll(async () => Math.abs((await pie.boundingBox())!.width - (await inner())))
      .toBeLessThanOrEqual(1)
  })
})
