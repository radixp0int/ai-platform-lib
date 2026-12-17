import { expect, test } from '../../../../tests/story'

test.describe('QueueDock', () => {
  test('queued messages are a named list, each item saying its place', async ({ story, page }) => {
    await story.open('chat-components-queuedock--queued')
    const list = page.getByRole('list', { name: 'Queued messages' })
    await expect(list.getByRole('listitem')).toHaveCount(3)
    await expect(
      list.getByRole('listitem', { name: /^Queued message 1 of 3: How long to a first reply/ }),
    ).toBeVisible()
  })

  test('held, it says nothing will send and offers Resume', async ({ story, page }) => {
    await story.open('chat-components-queuedock--held')
    await expect(page.getByRole('status')).toContainText('Nothing sends until you resume')
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()
  })

  test('the dock folds to its header and back', async ({ story, page }) => {
    await story.open('chat-components-queuedock--queued')
    const fold = page.getByRole('button', { name: /^Minimize/ })
    await expect(fold).toHaveAttribute('aria-expanded', 'true')
    await fold.click()
    const unfold = page.getByRole('button', { name: 'Expand the queue' })
    await expect(unfold).toHaveAttribute('aria-expanded', 'false')
    await expect(
      page.getByRole('list', { name: 'Queued messages' }).getByRole('listitem'),
    ).toHaveCount(1)
    await unfold.click()
    await expect(
      page.getByRole('list', { name: 'Queued messages' }).getByRole('listitem'),
    ).toHaveCount(3)
  })

  test('every row action names the message it acts on', async ({ story, page }) => {
    await story.open('chat-components-queuedock--queued')
    await expect(page.getByTitle('Drag to reorder')).toHaveCount(3)
    await expect(page.getByRole('button', { name: 'Remove queued message 2' })).toBeAttached()
    await expect(
      page.getByRole('button', { name: 'More options for queued message 2' }),
    ).toBeAttached()
  })

  test('building a chain, Run is disabled until there is a first question', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-queuedock--planning-chain')
    await expect(page.getByRole('button', { name: 'Run queue' })).toBeDisabled()
    await expect(page.getByRole('status')).toContainText('Nothing runs until you start it')
  })

  test('simple is an Up next strip: remove, or click to edit, and nothing else', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-queuedock--simple')
    await expect(page.getByRole('status')).toContainText('Up next')
    await expect(page.getByText('Click a message to edit it')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Pause/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /clear all/i })).toHaveCount(0)
    await expect(page.getByTitle('Drag to reorder')).toHaveCount(0)
    await page.getByRole('button', { name: 'Remove queued message 1' }).click()
    await expect(
      page.getByRole('list', { name: 'Queued messages' }).getByRole('listitem'),
    ).toHaveCount(2)
  })

  test('simple, stopped, says so and offers Clear and Send them', async ({ story, page }) => {
    await story.open('chat-components-queuedock--simple-stopped')
    await expect(page.getByRole('status')).toContainText('Stopped')
    await expect(page.getByRole('button', { name: 'Clear', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Send them' }).click()
    await expect(page.getByRole('status')).toContainText('Up next')
  })
})
