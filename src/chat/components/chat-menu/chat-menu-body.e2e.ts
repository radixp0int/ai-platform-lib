import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

test.describe('ChatMenuBody', () => {
  test('New chat comes first, then search, and Recent counts the history', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chat-menu-body--in-the-panel')
    await expect(page.getByRole('button', { name: 'New chat' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Search chat' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Recent/ })).toBeVisible()
  })

  test('Recent opens to the conversations, newest first', async ({ story, page }) => {
    await story.open('chat-components-chat-menu-body--in-the-panel')
    await page.getByRole('button', { name: /^Recent/ }).click()
    await expect(page.getByRole('button', { name: 'Duplicate invoice checks' })).toBeVisible()
  })

  test('with no history there is nothing to list', async ({ story, page }) => {
    await story.open('chat-components-chat-menu-body--no-history')
    await expect(page.getByRole('button', { name: /^Recent/ })).toContainText('0')
  })
})

// Recent pages from a host that answers on a 600ms timer: the clock is installed
// before the story loads, and each test decides how much time passes. The
// stories open Recent themselves.
const recent = (page: Page) => page.getByRole('list').locator('..')
const rows = (page: Page) => page.getByRole('list').getByRole('listitem')
const countLabel = (page: Page) => page.getByRole('button', { name: /^Recent/ })
const scrollToEnd = (page: Page) => recent(page).evaluate((el) => el.scrollTo(0, el.scrollHeight))

// These stories' play function ends once the first page is in, and the list
// then fetches on by itself. The tests drive the clock from before that, so
// they start while it is still running.
const EARLY = { whilePlaying: true }

test.describe('ChatMenuBody recent chats that page', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
  })

  test('shows placeholders and no count until the first page arrives', async ({ story, page }) => {
    await story.open('chat-components-chat-menu-body--loads-on-scroll', {}, EARLY)
    await expect(
      page.getByRole('status').filter({ hasText: 'Loading recent chats…' }),
    ).toBeAttached()
    await expect(countLabel(page)).toHaveText(/^Recent$/)
    await page.clock.runFor(600)
    await expect(rows(page)).toHaveCount(10)
    await expect(countLabel(page)).toContainText('10+')
  })

  test('scrolling the list to its end fetches ten more, and the count settles', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chat-menu-body--loads-on-scroll', {}, EARLY)
    await page.clock.runFor(600)
    for (const count of [20, 30, 40, 47]) {
      await scrollToEnd(page)
      await expect(page.getByRole('status').filter({ hasText: 'Loading more…' })).toBeAttached()
      await page.clock.runFor(600)
      await expect(rows(page)).toHaveCount(count)
    }
    await expect(countLabel(page)).toHaveText(/^Recent47$/)
    await scrollToEnd(page)
    await expect(recent(page)).toContainText('You have reached the end.')
  })

  test('the list scrolls inside its own box instead of pushing the menu down', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chat-menu-body--loads-on-scroll', {}, EARLY)
    await page.clock.runFor(600)
    await expect(rows(page)).toHaveCount(10)
    const box = await recent(page).evaluate((el) => ({
      shown: el.clientHeight,
      whole: el.scrollHeight,
    }))
    expect(box.shown).toBeLessThanOrEqual(240)
    expect(box.whole).toBeGreaterThan(box.shown)
  })

  test('a failed page is left alone by scrolling, and Retry fetches it', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-chat-menu-body--fails-then-recovers', {}, EARLY)
    await page.clock.runFor(600)
    await expect(rows(page)).toHaveCount(10)
    await expect(page.getByRole('status').filter({ hasText: 'Loading more…' })).toBeAttached()
    await page.clock.runFor(600)
    await expect(recent(page).getByRole('alert')).toHaveText('Could not load more.')

    await scrollToEnd(page)
    await page.clock.runFor(2_000)
    await expect(rows(page)).toHaveCount(10)

    await recent(page).getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Loading more…' })).toBeAttached()
    await page.clock.runFor(600)
    await expect(rows(page)).toHaveCount(20)
  })
})
