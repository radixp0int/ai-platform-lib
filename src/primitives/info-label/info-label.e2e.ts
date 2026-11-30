import { expect, test } from '../../../tests/story'

test.describe('InfoLabel', () => {
  test('names the button by what it explains', async ({ story, page }) => {
    await story.open('primitives-info-label--default')
    await expect(
      page.getByRole('button', { name: /^About grounded: Answers whose claims/ }),
    ).toBeVisible()
  })

  test('shows the explanation on keyboard focus', async ({ story, page }) => {
    await story.open('primitives-info-label--default')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('tooltip')).toContainText('backed by a source')
  })

  test('sits inside a stat tile’s label', async ({ story }) => {
    const root = await story.open('primitives-info-label--on-a-stat-tile')
    await expect(root).toContainText('Grounded')
    await expect(root).toContainText('92%')
  })
})
