import { expect, test } from '../../../../tests/story'

test.describe('StepPreview', () => {
  test('says the stage, step and summary', async ({ story, page }) => {
    await story.open('workflows-components-step-preview--default')
    const card = page.getByRole('region', { name: 'Step preview' })
    await expect(card).toContainText('Approve')
    await expect(card.getByRole('heading', { name: 'Buyer approval' })).toBeVisible()
    await expect(card.getByRole('button', { name: 'Open in details' })).toBeVisible()
  })

  test('sets a code step’s title in monospace', async ({ story, page }) => {
    await story.open('workflows-components-step-preview--code')
    await expect(page.getByRole('heading', { name: 'registry.lookup' })).toHaveCSS(
      'font-family',
      /mono/i,
    )
  })

  test('takes the host’s word for opening', async ({ story, page }) => {
    await story.open('workflows-components-step-preview--title-only')
    await expect(page.getByRole('button', { name: 'Open step' })).toBeVisible()
  })
})
