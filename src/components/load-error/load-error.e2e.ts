import { expect, test } from '../../../tests/story'

test.describe('LoadError', () => {
  test('offers a retry and a link back', async ({ story, page }) => {
    await story.open('components-load-error--default')
    await expect(page.getByRole('heading', { name: 'This run couldn’t be loaded' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Back to Workflows' })).toHaveAttribute(
      'href',
      '#workflows',
    )
  })

  test('has no link when there is nowhere to go back to', async ({ story, page }) => {
    await story.open('components-load-error--retry-only')
    await expect(page.getByRole('link')).toHaveCount(0)
  })

  test('words the retry as it is told', async ({ story, page }) => {
    await story.open('components-load-error--as-a-card')
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible()
  })

  test('at page size, is an alert that folds the raw error away', async ({ story, page }) => {
    await story.open('components-load-error--page')
    await expect(page.getByRole('alert').getByRole('heading', { level: 1 })).toHaveText(
      'General error',
    )
    const raw = page.getByText('ChunkLoadError', { exact: false })
    await expect(raw).toBeHidden()
    await page.getByText('Error details').click()
    await expect(raw).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy details' })).toBeVisible()
  })
})
