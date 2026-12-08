import { expect, test } from '../../../tests/story'

test.describe('ChartKit', () => {
  test('the palette shows ten series colours, each its own, then Other', async ({
    story,
    page,
  }) => {
    await story.open('components-chartkit--palette')
    const slots = page.locator('[data-slot] > span:first-child')
    await expect(slots).toHaveCount(11)
    const colours = await slots.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    )
    expect(new Set(colours).size).toBe(11)
    expect(colours.every((c) => c !== 'rgba(0, 0, 0, 0)')).toBe(true)
  })

  test('the palette has its own dark steps', async ({ story, page }) => {
    await story.open('components-chartkit--palette')
    const first = page.locator('[data-slot="1"] > span:first-child')
    const light = await first.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect
      .poll(() => first.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(light)
  })

  test('an empty chart says so, under its name', async ({ story, page }) => {
    await story.open('components-chartkit--empty')
    await expect(page.getByRole('group', { name: 'Tickets by channel' })).toHaveText(
      'No data to show',
    )
  })
})

test.describe('Filling a dashboard', () => {
  test('each chart fills its tile, and follows the tiles as they grow', async ({ story, page }) => {
    await story.open('components-chartkit--fill')
    const tiles = page.locator('[data-tile]')
    await expect(tiles).toHaveCount(4)
    // A chart's box: what its tile leaves after the padding and the title.
    const room = () =>
      tiles.evaluateAll((els) =>
        els.map((tile) => {
          const chart = tile.querySelector('[data-chart]')!.getBoundingClientRect()
          const body = tile.querySelector('h3')!.nextElementSibling!.getBoundingClientRect()
          return { chart: Math.round(chart.height), body: Math.round(body.height) }
        }),
      )
    for (const { chart, body } of await room())
      expect(Math.abs(chart - body)).toBeLessThanOrEqual(1)
    const before = await room()
    const column = page.locator(
      '[data-tile="Questions per day by outcome"] [data-column="Nov 13"] > div',
    )
    const tall = (await column.boundingBox())!.height

    await page.getByRole('slider', { name: 'Tile height' }).fill('420')
    await expect.poll(async () => (await room())[0].chart).toBe(before[0].chart + 140)
    for (const [k, { chart, body }] of (await room()).entries()) {
      expect(Math.abs(chart - body)).toBeLessThanOrEqual(1)
      expect(chart).toBeGreaterThan(before[k].chart)
    }
    // The columns are drawn to the taller plot, not stretched.
    await expect.poll(async () => (await column.boundingBox())!.height).toBeGreaterThan(tall + 100)
  })

  test('a narrow tile puts the pie’s key under it', async ({ story, page }) => {
    await story.open('components-chartkit--fill')
    const pie = page.locator('[data-chart="pie"]')
    await page.getByRole('slider', { name: 'Dashboard width' }).fill('320')
    await expect.poll(() => pie.evaluate((el) => getComputedStyle(el).flexDirection)).toBe('column')
    const tile = (await page.locator('[data-tile="Tickets by channel"]').boundingBox())!
    expect((await pie.boundingBox())!.width).toBeLessThanOrEqual(tile.width)
  })
})
