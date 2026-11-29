import { expect, test } from '../../../tests/story'

test.describe('RangePicker', () => {
  test('a preset is picked in one press', async ({ story, page }) => {
    await story.open('components-range-picker--default')
    await page.getByRole('button', { name: '7 days' }).click()
    await expect(page.getByRole('button', { name: '7 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('Custom range opens a popover, and Escape leaves the pick alone', async ({
    story,
    page,
  }) => {
    await story.open('components-range-picker--default')
    await page.getByRole('button', { name: 'Custom range' }).click()
    const popover = page.getByRole('dialog', { name: 'Custom date range' })
    await expect(popover).toContainText('Back to Oct 26')
    await page.keyboard.press('Escape')
    await expect(popover).toHaveCount(0)
    await expect(page.getByRole('button', { name: '14 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('applying a custom range names it on its button', async ({ story, page }) => {
    await story.open('components-range-picker--separate-fields')
    await page.getByRole('button', { name: 'Custom range' }).click()
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.getByRole('button', { name: 'Nov 2 – Nov 15' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('says why a range will not do, and stays open', async ({ story, page }) => {
    await story.open('components-range-picker--separate-fields')
    await page.getByRole('button', { name: 'Custom range' }).click()
    const from = page.getByRole('textbox', { name: 'From' })
    await from.fill('2026-11-20')
    await from.press('Enter')
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'The first date has to come before the second.',
    )
    await expect(page.getByRole('dialog', { name: 'Custom date range' })).toBeVisible()
  })
})
