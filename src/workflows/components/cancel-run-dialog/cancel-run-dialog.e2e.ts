import { expect, test } from '../../../../tests/story'

test.describe('CancelRunDialog', () => {
  test('asks about the run by number', async ({ story, page }) => {
    await story.open('workflows-components-cancel-run-dialog--open')
    const dialog = page.getByRole('dialog', { name: 'Cancel run R-2041?' })
    await expect(dialog).toContainText('Steps still to come won’t run.')
  })

  test('keeping it running closes without canceling', async ({ story, page }) => {
    await story.open('workflows-components-cancel-run-dialog--default')
    await page.getByRole('button', { name: 'Cancel run…' }).click()
    await page.getByRole('button', { name: 'Keep it running' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText('Run R-2041 canceled')).toHaveCount(0)
  })

  test('confirming cancels and closes', async ({ story, page }) => {
    await story.open('workflows-components-cancel-run-dialog--default')
    await page.getByRole('button', { name: 'Cancel run…' }).click()
    await page.getByRole('button', { name: 'Cancel run', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByText('Run R-2041 canceled')).toBeVisible()
  })
})
