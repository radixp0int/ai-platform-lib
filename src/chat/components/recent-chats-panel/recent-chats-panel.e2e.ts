import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

test.describe('RecentChatsPanel', () => {
  test('each conversation is a button, with the open one marked current', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-recentchatspanel--default')
    await expect(page.getByRole('button')).toHaveCount(4)
    await expect(page.locator('[aria-current="true"]')).toContainText('Monthly support summary')
  })

  test('choosing another moves the mark', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--default')
    await page.getByRole('button', { name: /^Q3 vendor renewals/ }).click()
    await expect(page.locator('[aria-current="true"]')).toContainText('Q3 vendor renewals')
    await expect(page.locator('[aria-current="true"]')).toHaveCount(1)
  })

  test('long titles are cut to one line so every row is the same height', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-recentchatspanel--long-titles')
    const heights = await page
      .getByRole('button')
      .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height))
    expect(new Set(heights).size).toBe(1)
  })

  test('with no conversations it lists none, and says so', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--empty')
    await expect(page.getByRole('button')).toHaveCount(0)
    await expect(page.getByText('No recent chats yet.')).toBeVisible()
  })
})

// The host in these stories answers on a 600ms timer, so the clock is installed
// before the story loads and each test decides how much time passes.
const panel = (page: Page) => page.getByRole('region', { name: 'Recent chats' })
const chats = (page: Page) =>
  panel(page)
    .getByRole('button')
    .filter({ hasNotText: /Load more|Loading more|Try again/ })
const scrollToEnd = (page: Page) => panel(page).evaluate((el) => el.scrollTo(0, el.scrollHeight))
const loadingMore = (page: Page) =>
  panel(page).getByRole('status').filter({ hasText: 'Loading more…' })

// These stories' play function ends once the first page is in, and the list
// then fetches on by itself. The tests drive the clock from before that, so
// they start while it is still running.
const EARLY = { whilePlaying: true }

test.describe('RecentChatsPanel paging', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install()
  })

  test('shows placeholders until the first ten chats arrive', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--loads-on-scroll', {}, EARLY)
    await expect(panel(page).getByRole('status')).toHaveText('Loading recent chats…')
    await expect(chats(page)).toHaveCount(0)
    await page.clock.runFor(600)
    await expect(chats(page)).toHaveCount(10)
    await expect(panel(page)).not.toContainText('Loading recent chats…')
  })

  test('scrolling to the end fetches ten more, until the history runs out', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-recentchatspanel--loads-on-scroll', {}, EARLY)
    await page.clock.runFor(600)
    for (const count of [20, 30, 40, 47]) {
      await scrollToEnd(page)
      await expect(loadingMore(page)).toBeAttached()
      await page.clock.runFor(600)
      await expect(chats(page)).toHaveCount(count)
    }
    await scrollToEnd(page)
    await expect(panel(page)).toContainText('You have reached the end.')
    await expect(panel(page).getByRole('button', { name: 'Load more' })).toHaveCount(0)
  })

  test('a failed page is left alone by scrolling, and Retry fetches it', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-recentchatspanel--fails-then-recovers', {}, EARLY)
    await page.clock.runFor(600)
    await expect(chats(page)).toHaveCount(10)
    await expect(loadingMore(page)).toBeAttached()
    await page.clock.runFor(600)
    await expect(panel(page).getByRole('alert')).toHaveText('Could not load more.')

    await scrollToEnd(page)
    await page.clock.runFor(2_000)
    await expect(loadingMore(page)).toHaveCount(0)
    await expect(chats(page)).toHaveCount(10)

    await panel(page).getByRole('button', { name: 'Try again' }).click()
    await expect(loadingMore(page)).toBeAttached()
    await page.clock.runFor(600)
    await expect(chats(page)).toHaveCount(20)
    await expect(panel(page).getByRole('alert')).toHaveCount(0)
  })

  test('with auto off only the button fetches', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--button-only')
    await page.clock.runFor(600)
    await expect(chats(page)).toHaveCount(10)
    await scrollToEnd(page)
    await page.clock.runFor(2_000)
    await expect(chats(page)).toHaveCount(10)

    await panel(page).getByRole('button', { name: 'Load more' }).click()
    await page.clock.runFor(600)
    await expect(chats(page)).toHaveCount(20)
  })
})

test.describe('RecentChatsPanel states', () => {
  test('placeholders are the height of the rows that replace them', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--loading')
    const placeholder = await page
      .getByRole('status')
      .locator('> div[aria-hidden]')
      .first()
      .evaluate((el) => el.getBoundingClientRect().height)
    await story.open('chat-components-recentchatspanel--default')
    const row = await page
      .getByRole('button')
      .first()
      .evaluate((el) => el.getBoundingClientRect().height)
    expect(placeholder).toBeCloseTo(row, 0)
  })

  test('with nothing yet it says so', async ({ story, page }) => {
    await story.open('chat-components-recentchatspanel--nothing-yet')
    await expect(page.getByText('No recent chats yet.')).toBeVisible()
    await expect(page.getByRole('button')).toHaveCount(0)
  })
})
