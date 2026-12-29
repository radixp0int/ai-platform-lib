import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'
import { DEFAULT_TENANT_NAME } from '../../fixtures/platform/tenants'

test.describe('App shell — the Finals 2.0 frame', () => {
  test('Home opens with its panel listing every area, Overview marked', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const panel = page.getByRole('complementary', { name: 'Home' })
    await expect(panel).toBeVisible()
    for (const name of ['Use', 'Build', 'Automate', 'Measure', 'Govern']) {
      await expect(panel.getByText(name, { exact: true })).toBeVisible()
    }
    await expect(panel.getByRole('link', { name: /^Overview/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('Ingestion is a page of Home: its row is marked and Home stays the app', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const panel = page.getByRole('complementary', { name: 'Home' })
    await panel.getByRole('link', { name: /^Ingestion/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ingestion' })).toBeVisible()
    await expect(panel.getByRole('link', { name: /^Ingestion/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(panel.getByRole('link', { name: /^Overview/ })).not.toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('Chat stays an app of its own, with its own panel', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('complementary', { name: 'Home' })
      .getByRole('link', { name: /^Chat Ask/ })
      .click()
    await expect(page.getByRole('complementary', { name: 'Chat' })).toBeVisible()
    await expect(page.getByRole('complementary', { name: 'Home' })).toHaveCount(0)
  })

  test('Tenants marks Tenant Admin > Tenants in the Home panel', async ({ story, page }) => {
    await story.open('recipes-tenants--default')
    const panel = page.getByRole('complementary', { name: 'Home' })
    await expect(panel.getByRole('link', { name: /^Tenants/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('the tenant switcher sits beside the logo before any favorites are saved', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const bar = page.getByRole('banner').first()
    const logo = (await bar.getByRole('link', { name: /go to Home/ }).boundingBox())!
    const switcher = (await bar.getByRole('button', { name: DEFAULT_TENANT_NAME }).boundingBox())!
    expect(switcher.x).toBeGreaterThan(logo.x + logo.width)
    expect(switcher.x).toBeLessThan(logo.x + logo.width + 60)
    await expect(bar.getByRole('navigation', { name: 'Favorite pages' })).toHaveCount(0)
  })
})

test.describe('App shell — content width', () => {
  test.use({ viewport: { width: 1600, height: 1000 } })

  const root = (page: Page) => page.locator('html')
  const widthOf = async (locator: Locator) => Math.round((await locator.boundingBox())!.width)

  /** Avatar, User settings, a width, Done: the way the setting is meant to be found. */
  async function choose(page: Page, width: 'Standard' | 'Wide') {
    await page.getByRole('button', { name: /account/i }).click()
    await page.getByRole('menuitem', { name: /User settings/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Settings' })
    await dialog.getByRole('radio', { name: width }).click()
    await dialog.getByRole('button', { name: 'Done' }).click()
  }

  test('set once from the avatar, it widens every page and survives a reload', async ({
    story,
    page,
  }) => {
    await story.open('recipes-tenants--default')
    const card = page.getByRole('table').first()
    const standard = await widthOf(card)
    await choose(page, 'Wide')
    await expect(root(page)).toHaveAttribute('data-content-width', 'wide')
    await expect.poll(() => widthOf(card)).toBeGreaterThan(standard + 100)

    // The same setting on another page, which has no button of its own.
    await page.getByRole('link', { name: /^Ingestion/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ingestion' })).toBeVisible()
    await expect(root(page)).toHaveAttribute('data-content-width', 'wide')
    await expect(page.getByRole('button', { name: /every page$/ })).toHaveCount(0)

    await page.reload()
    await expect(root(page)).toHaveAttribute('data-content-width', 'wide')

    await choose(page, 'Standard')
    await expect(root(page)).not.toHaveAttribute('data-content-width', 'wide')
  })

  test('the chat’s button widens the thread and the box, and the menu stays', async ({
    story,
    page,
  }) => {
    await story.open('recipes-chat--default')
    const menu = page.getByRole('complementary', { name: 'Chat' })
    const menuWidth = await widthOf(menu)
    const box = page.getByRole('textbox').first()
    const standard = await widthOf(box)
    await page.getByRole('button', { name: 'Wide content · every page' }).click()
    await expect.poll(() => widthOf(box)).toBeGreaterThan(standard + 100)
    expect(await widthOf(menu)).toBe(menuWidth)

    await page.getByRole('button', { name: 'Standard width · every page' }).click()
    await expect.poll(() => widthOf(box)).toBe(standard)
  })
})

test.describe('App shell — landmarks', () => {
  test('a page has one banner, the top bar, and its content is the main', async ({
    story,
    page,
  }) => {
    for (const id of ['recipes-overview--default', 'recipes-app-shell--notifications']) {
      await story.open(id)
      await expect(page.getByRole('banner')).toHaveCount(1)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    }
  })
})
