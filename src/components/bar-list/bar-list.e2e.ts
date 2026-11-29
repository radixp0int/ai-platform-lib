import { expect, test } from '../../../tests/story'

test.describe('BarList', () => {
  test('lists each name with its value under the list’s label', async ({ story, page }) => {
    await story.open('components-bar-list--default')
    const list = page.getByRole('list', { name: 'Questions by topic' })
    await expect(list.getByRole('listitem')).toHaveCount(5)
    await expect(list.getByRole('listitem').first()).toHaveText('Refunds312')
    await expect(list.getByRole('button')).toHaveCount(0)
  })

  test('a selectable row presses and lets go from the keyboard', async ({ story, page }) => {
    await story.open('components-bar-list--selectable')
    const row = page.getByRole('button', { name: /Shipping/ })
    await row.focus()
    await page.keyboard.press('Enter')
    await expect(row).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Enter')
    await expect(row).toHaveAttribute('aria-pressed', 'false')
  })

  test('writes values the way format says', async ({ story, page }) => {
    await story.open('components-bar-list--formatted')
    await expect(page.getByText('$48.2k')).toBeVisible()
  })
})
