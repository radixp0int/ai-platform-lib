import { expect, test } from '../../../tests/story'

test.describe('ColumnChart', () => {
  test('is a picture named by its label, one column a value', async ({ story, page }) => {
    const root = await story.open('components-column-chart--default')
    await expect(page.getByRole('img', { name: 'Errors per day, 72 in all' })).toBeVisible()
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
