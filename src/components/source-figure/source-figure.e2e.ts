import { expect, test } from '../../../tests/story'

test.describe('SourceFigure', () => {
  test('a drawn figure is captioned, with its source a click away', async ({ story, page }) => {
    await story.open('components-sourcefigure--drawn')
    const figure = page.getByRole('figure')
    await expect(figure).toContainText('Heatmap')
    await page.getByRole('button', { name: 'Show source' }).click()
    await expect(figure.locator('pre')).toContainText('"type": "heatmap"')
    await page.getByRole('button', { name: 'Show chart' }).click()
    await expect(figure.locator('pre')).toHaveCount(0)
  })

  test('each view takes the place of the drawing', async ({ story, page }) => {
    await story.open('components-sourcefigure--with-views')
    await page.getByRole('button', { name: 'Show the numbers' }).click()
    await expect(page.getByText('The busiest block is Tuesday 10:00')).toBeVisible()
    await expect(page.getByRole('group', { name: /Tickets opened/ })).toHaveCount(0)
  })

  test('pending is busy, with no controls', async ({ story, page }) => {
    await story.open('components-sourcefigure--pending')
    await expect(page.getByRole('figure')).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByRole('figure')).toContainText('Drawing chart')
    await expect(page.getByRole('figure').getByRole('button')).toHaveCount(0)
  })

  test('failed says so, and shows the source', async ({ story, page }) => {
    await story.open('components-sourcefigure--failed')
    await expect(page.getByRole('figure')).toContainText('This chart has an error')
    await expect(page.getByRole('figure').locator('pre')).toContainText('heatmap')
  })
})
