import { expect, test } from '../../../tests/story'

test.describe('ColumnChart', () => {
  test('is a chart named by its label, one column a value', async ({ story, page }) => {
    const root = await story.open('components-column-chart--default')
    await expect(page.getByRole('group', { name: 'Errors per day, 72 in all' })).toBeVisible()
    await expect(root.locator('[data-column]')).toHaveCount(7)
  })

  test('describes the column under the pointer', async ({ story, page }) => {
    const root = await story.open('components-column-chart--part')
    await root.locator('[data-column="Nov 11"]').hover()
    await expect(page.getByText('Nov 11: 11 of 18 were timeouts')).toBeVisible()
  })

  test('a long run writes only some labels, the last among them', async ({ story, page }) => {
    await story.open('components-column-chart--long-run')
    await expect(page.getByText('Nov 28', { exact: true })).toBeVisible()
    await expect(page.getByText('Nov 2', { exact: true })).toHaveCount(0)
  })
})

test.describe('ColumnChart with many columns', () => {
  test('keeps every column in the plot, the last under its label', async ({ story, page }) => {
    const root = await story.open('components-column-chart--many-columns')
    const plot = (await page
      .getByRole('group', { name: 'Errors per day over 200 days' })
      .boundingBox())!
    const first = (await root.locator('[data-column="Day 1"]').boundingBox())!
    const last = (await root.locator('[data-column="Day 200"]').boundingBox())!
    expect(first.x).toBeGreaterThanOrEqual(plot.x)
    expect(last.x + last.width).toBeLessThanOrEqual(plot.x + plot.width + 0.5)
    // The last label ends flush with its column's edge of the plot.
    const label = (await root.getByText('Day 200', { exact: true }).last().boundingBox())!
    expect(Math.abs(label.x + label.width - (plot.x + plot.width))).toBeLessThan(2)
  })
})

test.describe('ColumnChart stacked', () => {
  test('stacks each column into its types, the first at the foot', async ({ story }) => {
    const root = await story.open('components-column-chart--stacked')
    const spike = root.locator('[data-column="Nov 23"]')
    await expect(spike.locator('[data-segment]')).toHaveCount(4)
    const foot = (await spike.locator('[data-segment="Unsupported claim"]').boundingBox())!
    const head = (await spike.locator('[data-segment="Timeout"]').boundingBox())!
    expect(foot.y).toBeGreaterThan(head.y)
    // Nine of the day's fifteen are out-of-date sources, the tallest piece.
    const stale = (await spike.locator('[data-segment="Out-of-date source"]').boundingBox())!
    expect(stale.height).toBeGreaterThan(foot.height * 3)
  })

  test('draws a key for the types', async ({ story }) => {
    const root = await story.open('components-column-chart--stacked')
    const key = root.getByRole('list')
    for (const name of ['Unsupported claim', 'Wrong citation', 'Out-of-date source', 'Timeout']) {
      await expect(key).toContainText(name)
    }
  })

  test('gives each column’s total and its types in the tooltip', async ({ story }) => {
    const root = await story.open('components-column-chart--stacked')
    await root.locator('[data-column="Nov 23"]').hover()
    const tip = root.locator('[data-tooltip]')
    await expect(tip).toContainText('Nov 23')
    await expect(tip).toContainText('15')
    // The top of the stack first.
    await expect(tip).toHaveText(
      /Timeout3.*Out-of-date source9.*Wrong citation1.*Unsupported claim2/,
    )
  })

  test('keeps the tooltip inside the chart at both ends', async ({ story }) => {
    const root = await story.open('components-column-chart--stacked')
    const chart = (await root.locator('[data-chart="columns"]').boundingBox())!
    for (const label of ['Nov 11', 'Nov 24']) {
      await root.locator(`[data-column="${label}"]`).hover()
      const tip = (await root.locator('[data-tooltip]').boundingBox())!
      expect(tip.x, `${label}: left edge`).toBeGreaterThanOrEqual(chart.x - 0.5)
      expect(tip.x + tip.width, `${label}: right edge`).toBeLessThanOrEqual(
        chart.x + chart.width + 0.5,
      )
    }
  })

  test('the keys step through the columns and Esc puts the tooltip away', async ({
    story,
    page,
  }) => {
    const root = await story.open('components-column-chart--stacked')
    const plot = page.getByRole('group', { name: /^Errors per day, Nov 11 to 24/ })
    const tip = root.locator('[data-tooltip]')
    await plot.focus()
    await expect(tip).toHaveCount(0)
    await page.keyboard.press('ArrowRight')
    await expect(tip).toContainText('Nov 11')
    await page.keyboard.press('ArrowRight')
    await expect(tip).toContainText('Nov 12')
    await page.keyboard.press('End')
    await expect(tip).toContainText('Nov 24')
    await page.keyboard.press('Home')
    await expect(tip).toContainText('Nov 11')
    await page.keyboard.press('Escape')
    await expect(tip).toHaveCount(0)
  })

  test('says the column aloud for the keys, and nothing for the pointer', async ({
    story,
    page,
  }) => {
    const root = await story.open('components-column-chart--stacked')
    const aloud = root.locator('[aria-live="polite"]')
    await root.locator('[data-column="Nov 12"]').hover()
    await expect(aloud).toHaveText('')
    await page.mouse.move(0, 0)
    await page.getByRole('group', { name: /^Errors per day, Nov 11 to 24/ }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(aloud).toContainText('Nov 11')
  })

  test('lets `describe` write the tooltip and `legend` go', async ({ story }) => {
    const root = await story.open('components-column-chart--stacked-own-tooltip')
    await expect(root.getByRole('list')).toHaveCount(0)
    await root.locator('[data-column="Nov 11"]').hover()
    await expect(root.locator('[data-tooltip]')).toHaveText('Nov 11: 47 answered, 6 not')
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-column-chart--empty')
    const empty = page.getByRole('group', { name: 'Errors per day' })
    await expect(empty).toHaveText('No data to show')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})

test.describe('Filling its parent', () => {
  test('takes the tile’s height, less its padding', async ({ story, page }) => {
    await story.open('components-column-chart--fill')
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
