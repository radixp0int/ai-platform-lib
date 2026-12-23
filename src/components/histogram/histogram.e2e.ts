import { expect, test } from '../../../tests/story'

test.describe('Histogram', () => {
  test('keeps a bin’s tooltip inside the chart, at either end', async ({ story, page }) => {
    const root = await story.open('components-histogram--default')
    const chart = (await root.locator('[data-chart]').boundingBox())!
    const plot = (await root.getByRole('group').boundingBox())!
    for (const x of [plot.x + 2, plot.x + plot.width - 2]) {
      await page.mouse.move(x, plot.y + plot.height - 2)
      // Polled: a pointer's move is drawn a frame after it happens.
      await expect
        .poll(async () => {
          const tip = await root.locator('[data-tooltip]').boundingBox()
          return tip && tip.x >= chart.x - 0.5 && tip.x + tip.width <= chart.x + chart.width + 0.5
        }, `tooltip inside the chart at ${x}`)
        .toBe(true)
    }
    await expect(root.locator('[data-tooltip]')).toContainText('7 s or more')
    expect(story.errors).toEqual([])
  })
})
