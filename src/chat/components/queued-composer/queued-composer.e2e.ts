import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'
import { APP_NAME } from '../../../fixtures/platform/user'

const box = (page: Page) => page.getByRole('textbox', { name: `Message ${APP_NAME}` })
const queued = (page: Page) => page.getByRole('list', { name: 'Queued messages' })

async function send(page: Page, text: string) {
  await box(page).fill(text)
  await box(page).press('Enter')
}

/** How far the thread's view sits above its bottom edge, in px. */
const gap = (page: Page) =>
  page
    .locator('[data-thread]')
    .evaluate((node) => node.scrollHeight - node.scrollTop - node.clientHeight)

/** An answered question, long enough that the thread scrolls, read from the top. */
async function readFromTheTop(page: Page) {
  await send(page, 'Is the priority queue within the response policy?')
  await page.clock.runFor(60_000)
  await page.locator('[data-thread]').evaluate((node) => (node.scrollTop = 0))
  await expect(page.getByRole('button', { name: 'New messages' })).toBeVisible()
  expect(await gap(page)).toBeGreaterThan(120)
}

test.describe('QueuedComposer', () => {
  test('Up from an empty box reaches the last queued message', async ({ story, page }) => {
    await story.open('chat-components-queuedcomposer--queued')
    await box(page).press('ArrowUp')
    await expect(page.getByRole('listitem', { name: /^Queued message 3 of 3/ })).toBeFocused()
  })

  test('what is being typed takes its place at the end of the queue', async ({ story, page }) => {
    await story.open('chat-components-queuedcomposer--queued')
    await box(page).fill('One more')
    await expect(page.getByText('4th · on Enter')).toBeVisible()
  })

  test('before the first message there is no queue, chain or suggestions menu', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-queuedcomposer--before-the-first-message')
    await expect(box(page)).toBeVisible()
    await expect(queued(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Queue a question' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Suggested questions' })).toHaveCount(0)
  })

  test('with the queue off, Enter mid-answer leaves the draft waiting', async ({ story, page }) => {
    await story.open('chat-components-queuedcomposer--queue-switched-off')
    await expect(page.getByRole('button', { name: 'Queue a question' })).toHaveCount(0)
    await send(page, 'wait for me')
    await expect(box(page)).toHaveValue('wait for me')
  })

  test('in a thread, a question sent from further up comes into view', async ({ story, page }) => {
    await page.clock.install()
    await story.open('chat-components-queuedcomposer--in-a-thread')
    await readFromTheTop(page)
    await send(page, 'And since Friday?')
    await page.clock.runFor(60_000)
    await expect.poll(() => gap(page)).toBeLessThanOrEqual(1)
  })

  test('in a thread, running a queue from further up comes into view', async ({ story, page }) => {
    await page.clock.install()
    await story.open('chat-components-queuedcomposer--in-a-thread')
    await readFromTheTop(page)
    await page.getByRole('button', { name: 'Queue a question' }).click()
    await send(page, 'First step')
    await expect(queued(page).getByRole('listitem')).toHaveCount(1)
    expect(await gap(page)).toBeGreaterThan(120)
    await page.getByRole('button', { name: 'Run queue' }).click()
    await page.clock.runFor(60_000)
    await expect.poll(() => gap(page)).toBeLessThanOrEqual(1)
  })
})
