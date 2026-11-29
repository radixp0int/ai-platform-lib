import { expect, test } from '../../../../tests/story'

test.describe('ThreadHeader', () => {
  test('heads the thread with its title, line and actions', async ({ story, page }) => {
    await story.open('chat-components-thread-header--default')
    await expect(
      page.getByRole('heading', { name: 'Refund rules for large orders', level: 2 }),
    ).toBeVisible()
    await expect(page.getByText('Started today at 09:14', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Share' })).toBeVisible()
  })

  test('draws no actions when there are none', async ({ story, page }) => {
    await story.open('chat-components-thread-header--title-only')
    await expect(page.getByRole('button')).toHaveCount(0)
  })

  test('a long title truncates and keeps the actions on screen', async ({ story, page }) => {
    await page.setViewportSize({ width: 600, height: 400 })
    await story.open('chat-components-thread-header--long-title')
    await expect(page.getByRole('button', { name: 'Share' })).toBeInViewport()
  })
})
