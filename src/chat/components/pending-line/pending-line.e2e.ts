import { expect, test } from '../../../../tests/story'

test.describe('PendingLine', () => {
  test('says it is working on it, in the reasoning toggle’s type', async ({ story, page }) => {
    await story.open('chat-components-pendingline--default')
    const line = page.getByRole('status')
    await expect(line).toContainText('Working on it…')
    await expect(page.getByText('Working on it…')).toHaveClass(/ui-shimmer-text/)
  })

  test('says your own words', async ({ story, page }) => {
    await story.open('chat-components-pendingline--custom-words')
    await expect(page.getByRole('status')).toContainText('Looking through your files…')
  })

  test('says something new once a step’s time has passed', async ({ story, page }) => {
    await story.open('chat-components-pendingline--custom-steps')
    await expect(page.getByRole('status')).toContainText('Looking it up…')
    await expect(page.getByRole('status')).toContainText('Still looking…', { timeout: 6_000 })
  })

  test('says nothing, and draws nothing, when it is off', async ({ story, page }) => {
    await story.open('chat-components-pendingline--off')
    await page.waitForTimeout(600)
    await expect(page.getByRole('status')).toHaveCount(0)
  })
})
