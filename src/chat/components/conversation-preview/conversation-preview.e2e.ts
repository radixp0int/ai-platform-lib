import { expect, test } from '../../../../tests/story'

test.describe('ConversationPreview', () => {
  test('is a region with the chat’s facts, answer, sources and follow-ups', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-conversation-preview--default')
    const preview = page.getByRole('region', { name: 'Conversation preview' })
    await expect(preview).toContainText('6 messages')
    await expect(preview.getByText(/two approvers/)).toBeVisible()
    await expect(preview.getByRole('button', { name: /Who can approve/ })).toBeVisible()
    await expect(preview.getByRole('link', { name: 'Continue the chat' })).toHaveAttribute(
      'href',
      '#refunds',
    )
  })

  test('renames from the keyboard', async ({ story, page }) => {
    await story.open('chat-components-conversation-preview--default')
    await page.getByRole('button', { name: 'Rename' }).click()
    await page.getByRole('textbox', { name: 'Chat title' }).fill('Large refunds')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Large refunds' })).toBeVisible()
  })

  test('asks before deleting', async ({ story, page }) => {
    await story.open('chat-components-conversation-preview--default')
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Confirm delete' })
    await expect(confirm).toContainText('Refund rules for large orders')
    await confirm.getByRole('button', { name: 'Keep it' }).click()
    await expect(confirm).toHaveCount(0)
  })

  test('shows the way back only when there is one', async ({ story, page }) => {
    await story.open('chat-components-conversation-preview--with-back')
    await expect(page.getByRole('button', { name: 'All chats' })).toBeVisible()
    await story.open('chat-components-conversation-preview--pinned')
    await expect(page.getByRole('button', { name: 'All chats' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Unpin' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
