import { expect, test } from '../../../tests/story'

test.describe('LineChart', () => {
  test('is a picture named by its label', async ({ story, page }) => {
    await story.open('components-line-chart--default')
    await expect(page.getByRole('img', { name: 'Questions per day, 1,284 in all' })).toBeVisible()
  })

  test('pointing at it reads out the label and each series', async ({ story, page }) => {
    await story.open('components-line-chart--several-series')
    const plot = (await page.getByRole('img').last().boundingBox())!
    await page.mouse.move(plot.x + plot.width - 2, plot.y + plot.height / 2)
    const readout = page.getByRole('status')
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
})
