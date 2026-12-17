import { literal, startsWith } from '../../../tests/regexp'
import { expect, test } from '../../../tests/story'
import { OTHER_TENANT_NAME } from '../../fixtures/platform/tenants'
import { APP_NAME, DEMO_USER_FIRST_NAME } from '../../fixtures/platform/user'

test.describe('Top bar features', () => {
  test('global search reuses the overview actions, navigates, and returns focus on Escape', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const trigger = page.getByRole('button', { name: 'Search pages', exact: true })
    await trigger.click()
    const search = page.getByRole('dialog', { name: 'Search pages', exact: true })
    const box = search.getByRole('combobox', { name: 'Search pages and actions' })
    await expect(box).toBeFocused()
    await box.fill('upload')
    await expect(search.getByRole('option', { name: `Ask ${APP_NAME}: “upload”` })).toBeVisible()
    await search.getByRole('option', { name: /Upload documents/ }).click()
    await expect(search).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Close and discard this source' })).toBeVisible()
    await page.getByRole('button', { name: 'Close and discard this source' }).click()
    await page.keyboard.press('Control+k')
    await expect(box).toBeFocused()
    await box.fill('overview')
    await search.getByRole('option', { name: 'Overview', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: `Where to, ${DEMO_USER_FIRST_NAME}?` }),
    ).toBeVisible()
    await trigger.click()
    await box.press('Escape')
    await expect(search).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('search offers only the pages and actions available to the tenant', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--chat-only-tenant')
    await page.getByRole('button', { name: 'Search pages', exact: true }).click()
    const search = page.getByRole('dialog', { name: 'Search pages', exact: true })
    await expect(search.getByRole('option', { name: 'Chat', exact: true })).toBeVisible()
    await expect(search.getByRole('option', { name: /Ingestion|Insights|Workflows/ })).toHaveCount(
      0,
    )
    await search.getByRole('combobox').fill('UPLOAD')
    await expect(search.getByRole('option', { name: /Upload documents/ })).toHaveCount(0)
  })

  test('notifications load more, share read state with the full page, and open their destinations', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const trigger = page.getByRole('button', { name: /^Notifications,/ })
    await expect(trigger).toHaveAccessibleName('Notifications, 5 unread')
    await trigger.click()
    const menu = page.getByRole('dialog', { name: 'Notifications', exact: true })
    await expect(menu.getByRole('listitem')).toHaveCount(4)
    await menu.getByRole('button', { name: 'Load 4 more' }).click()
    await expect(menu.getByRole('listitem')).toHaveCount(8)
    await menu.getByRole('button', { name: 'Mark Approve review memo as read' }).click()
    await expect(trigger).toHaveAccessibleName('Notifications, 4 unread')
    await menu.getByRole('button', { name: 'View all notifications' }).click()
    await expect(menu).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Notifications' })).toBeVisible()
    await page
      .getByRole('group', { name: 'Notification filter' })
      .getByRole('button', { name: 'Unread (4)' })
      .click()
    await expect(page.getByRole('button', { name: /^Approve review memo/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Mark all as read' }).click()
    await expect(page.getByText('You’re all caught up. No unread notifications.')).toBeVisible()
    await expect(
      page.getByRole('banner').first().getByRole('button', { name: 'Notifications', exact: true }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'All', exact: true }).click()
    await page.getByRole('button', { name: /^Approve review memo/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  })

  test('two favorite pages become persistent tabs, with a limit and removal', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const bar = page.getByRole('banner').first()
    const favoritesButton = bar.getByRole('button', { name: 'Favorite pages', exact: true })
    const menu = page.getByRole('dialog', { name: 'Favorite pages', exact: true })
    await favoritesButton.click()
    await menu.getByRole('button', { name: 'Add Overview', exact: true }).click()
    await page.keyboard.press('Escape')
    await page
      .getByRole('complementary', { name: 'Home' })
      .getByRole('link', { name: /^Ingestion/ })
      .click()
    await favoritesButton.click()
    await menu.getByRole('button', { name: 'Add Ingestion', exact: true }).click()
    await page.keyboard.press('Escape')
    const tabs = bar.getByRole('navigation', { name: 'Favorite pages' })
    await expect(tabs.getByRole('link')).toHaveCount(2)
    await tabs.getByRole('link', { name: 'Overview', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: `Where to, ${DEMO_USER_FIRST_NAME}?` }),
    ).toBeVisible()
    await tabs.getByRole('link', { name: 'Ingestion', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ingestion' })).toBeVisible()
    await story.open('recipes-overview--default')
    await expect(tabs.getByRole('link')).toHaveCount(2)
    await page
      .getByRole('complementary', { name: 'Home' })
      .getByRole('link', { name: /^Insights/ })
      .click()
    await favoritesButton.click()
    await expect(menu.getByRole('button', { name: 'Add Insights', exact: true })).toBeDisabled()
    await menu.getByRole('button', { name: 'Remove Ingestion from favorites' }).click()
    await menu.getByRole('button', { name: 'Add Insights', exact: true }).click()
    await expect(tabs.getByRole('link', { name: 'Insights', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(tabs.getByRole('link', { name: 'Ingestion', exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await story.open('recipes-overview--chat-only-tenant')
    await favoritesButton.click()
    await expect(menu.getByText('No favorites yet.')).toBeVisible()
  })

  test('the top bar works from the keyboard alone, before and after a tenant switch', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const bar = page.getByRole('banner').first()
    const control = (name: string | RegExp) =>
      bar.getByRole('button', { name, exact: typeof name === 'string' })
    const switcher = control(/^Switch tenant/)
    const search = control('Search pages')
    const bell = control(/^Notifications/)
    const account = control(/^Account/)

    // Tab walks the bar in the order it reads.
    await page.keyboard.press('Tab')
    await expect(bar.getByRole('link', { name: `${APP_NAME}, go to Home` })).toBeFocused()
    for (const next of [switcher, control('Favorite pages'), search]) {
      await page.keyboard.press('Tab')
      await expect(next).toBeFocused()
    }
    await page.keyboard.press('Tab')
    await expect(control(/^Switch to (dark|light) mode$/)).toBeFocused()
    for (const next of [bell, account]) {
      await page.keyboard.press('Tab')
      await expect(next).toBeFocused()
    }

    // The tenant list takes focus when it opens, so it can be searched and
    // chosen from without the mouse. Choosing hands focus back to the button.
    await switcher.focus()
    await page.keyboard.press('Enter')
    const tenants = page.getByRole('dialog', { name: /^Switch tenant/ })
    await expect(tenants.getByRole('textbox')).toBeFocused()
    await page.keyboard.type(OTHER_TENANT_NAME.split(' ')[0])
    await page.keyboard.press('Tab')
    await expect(tenants.getByRole('button', { name: startsWith(OTHER_TENANT_NAME) })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(tenants).toHaveCount(0)
    await expect(switcher).toHaveAccessibleName(literal(OTHER_TENANT_NAME))
    await expect(switcher).toBeFocused()

    // Search and notifications start fresh for the new tenant, and still
    // answer the keyboard.
    await search.focus()
    await page.keyboard.press('Enter')
    const finder = page.getByRole('dialog', { name: 'Search pages', exact: true })
    await expect(finder.getByRole('combobox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(finder).toHaveCount(0)
    await expect(search).toBeFocused()

    await bell.focus()
    await page.keyboard.press('Enter')
    const inbox = page.getByRole('dialog', { name: 'Notifications', exact: true })
    await expect(inbox).toBeVisible()
    await expect(inbox.locator(':focus')).toHaveCount(1)
    // Tab past its last control closes it and goes on to the next one in the bar.
    await inbox.getByRole('button').last().focus()
    await page.keyboard.press('Tab')
    await expect(inbox).toHaveCount(0)
    await expect(account).toBeFocused()

    // Shift+Tab from the first control closes it and lands on its button.
    await page.keyboard.press('Enter')
    const menu = page.getByRole('dialog', { name: /^Account/ })
    await expect(menu.locator(':focus')).toHaveCount(1)
    await page.keyboard.press('Shift+Tab')
    await expect(menu).toHaveCount(0)
    await expect(account).toBeFocused()
  })

  for (const width of [375, 834]) {
    test(`top bar controls and popovers fit at ${width}px`, async ({ story, page }) => {
      await page.setViewportSize({ width, height: 900 })
      await story.open('recipes-app-shell--top-bar-features', { mode: 'dark' })
      const bar = page.getByRole('banner').first()
      for (const name of ['Search pages', 'Favorite pages', /^Notifications/]) {
        const trigger = bar.getByRole('button', { name, exact: typeof name === 'string' })
        const bounds = (await trigger.boundingBox())!
        expect(bounds.x).toBeGreaterThanOrEqual(0)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
        await trigger.click()
        const panel = page.getByRole('dialog')
        await expect(panel).toBeVisible()
        const box = (await panel.boundingBox())!
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
        await page.keyboard.press('Escape')
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true)
    })
  }
})
