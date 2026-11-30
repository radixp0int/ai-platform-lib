import { expect, test } from '../../../../tests/story'

test.describe('ConversationPanel', () => {
  test('lists the history row and each group of chats', async ({ story, page }) => {
    await story.open('chat-components-conversation-panel--default')
    await expect(page.getByRole('link', { name: /History/ })).toHaveAttribute('href', '#history')
    await expect(page.getByRole('region', { name: 'Today' }).getByRole('link')).toHaveCount(2)
  })

  test('marks the open chat', async ({ story, page }) => {
    await story.open('chat-components-conversation-panel--current-chat')
    await expect(page.getByRole('link', { name: /Late shipments/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('search narrows by title, and says when nothing matches', async ({ story, page }) => {
    await story.open('chat-components-conversation-panel--default')
    const search = page.getByRole('searchbox', { name: 'Search chats' })
    await search.fill('warranty')
    await expect(page.getByRole('link')).toHaveCount(1)
    await search.fill('zzz')
    await expect(page.getByText('No chats match.')).toBeVisible()
  })

  test('lists a fresh chat first under its section', async ({ story, page }) => {
    await story.open('chat-components-conversation-panel--fresh-chat')
    await expect(page.getByRole('region', { name: 'Today' })).toContainText(
      /How do returns work\?.*Late shipments/,
    )
  })
})
