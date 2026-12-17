import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'
import { APP_NAME, DEMO_USER } from '../../fixtures/platform/user'

const settings = (page: Page) => page.getByRole('dialog', { name: 'Settings' })

test.describe('Recipes/Settings', () => {
  test('the rail Settings item opens the dialog over the chat, on Profile and look', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--default')
    const dialog = settings(page)
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Profile and look' })).toBeVisible()
    // The chat page is behind it.
    await expect(
      page.getByRole('heading', { level: 1, name: /What should we work on/ }),
    ).toBeAttached()
  })

  test('the account menu opens it on Answer features, and the sections switch', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--features')
    const dialog = settings(page)
    await expect(dialog.getByRole('heading', { name: 'Answer features' })).toBeVisible()
    await dialog.getByRole('tab', { name: /Profile and look/ }).click()
    await expect(dialog.getByRole('heading', { name: 'Profile and look' })).toBeVisible()
  })

  test('Done closes it and leaves the chat page, and the rail opens it again', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--default')
    await settings(page).getByRole('button', { name: 'Done' }).click()
    await expect(settings(page)).toHaveCount(0)
    await expect(page.getByRole('textbox', { name: `Message ${APP_NAME}` })).toBeVisible()
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await expect(settings(page)).toBeVisible()
  })
})

test.describe('Recipes/Settings, away from the chat page', () => {
  test('is Profile and look alone, and the account menu offers no toggles', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--away-from-chat')
    const dialog = settings(page)
    await expect(dialog.getByRole('heading', { name: 'Profile and look' })).toBeVisible()
    await expect(dialog.getByRole('tab')).toHaveText(['Profile and look'])
    await expect(dialog.getByRole('switch')).toHaveCount(0)
    await expect(dialog.getByText('Saved on this device.', { exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: 'Done' }).click()
    await page.getByRole('button', { name: DEMO_USER.name }).click()
    await expect(page.getByRole('menuitem', { name: /User settings/ })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /Feature toggles/ })).toHaveCount(0)
  })

  test('the chat’s History page is not the chat page', async ({ story, page }) => {
    await story.open('recipes-chat-history--default')
    await expect(page.getByRole('complementary', { name: 'Chat' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Chat settings' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await expect(settings(page).getByRole('tab')).toHaveText([
      'Profile and look',
      'Conversation export',
    ])
  })
})

test.describe('Recipes/Settings, Profile and look', () => {
  test('holds the profile, theme, palette and highlight, with the list beside the pane', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--default')
    const dialog = settings(page)
    await expect(dialog.getByText(DEMO_USER.plan, { exact: true })).toBeVisible()
    await expect(dialog.getByRole('link', { name: /Manage account/ })).toBeVisible()
    await expect(dialog.getByRole('group', { name: 'Theme' })).toBeVisible()
    await expect(dialog.getByRole('radiogroup', { name: 'Palette' })).toBeVisible()
    await expect(dialog.getByRole('radiogroup', { name: 'Citation highlight' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Reset appearance' })).toBeVisible()
    await expect(dialog.getByText('Saved', { exact: true })).toBeVisible()

    // Wide: the list is a column to the left of the pane.
    const tab = await dialog.getByRole('tab', { name: 'Answer features' }).boundingBox()
    const heading = await dialog.getByRole('heading', { name: 'Profile and look' }).boundingBox()
    expect(tab!.x).toBeLessThan(heading!.x)
  })

  test('the close button does not open with a focus ring', async ({ story, page }) => {
    await story.open('recipes-settings--default')
    const close = page.getByRole('button', { name: 'Close dialog' })
    await expect(close).toBeVisible()
    await expect(close).not.toBeFocused()
  })

  test('the palette note and highlight preview follow the choice', async ({ story, page }) => {
    await story.open('recipes-settings--default')
    const dialog = settings(page)
    await dialog.getByRole('radio', { name: 'Deep' }).click()
    await expect(dialog.getByText('Deeper and cooler, with pure white headings.')).toBeVisible()
    await dialog.getByRole('radio', { name: 'Violet' }).click()
    await expect(dialog.locator('[data-chat-highlight]')).toHaveAttribute(
      'data-chat-highlight',
      'violet',
    )
    await dialog.getByRole('button', { name: 'Reset appearance' }).click()
    await expect(dialog.getByRole('radio', { name: 'Navy' })).toBeChecked()
    await expect(dialog.getByRole('radio', { name: 'Orange' })).toBeChecked()
  })

  test('choosing Dark puts the page in dark mode', async ({ story, page }) => {
    await story.open('recipes-settings--default')
    await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Dark' }).click()
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Light' }).click()
    await expect(page.locator('html')).toHaveClass(/\blight\b/)
  })

  test('dark mode renders without errors', async ({ story, page }) => {
    await story.open('recipes-settings--dark', { mode: 'dark' })
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(settings(page)).toBeVisible()
  })
})

test('the avatar’s User settings leads to Conversation export in Chat', async ({ story, page }) => {
  await story.open('recipes-settings--from-chat')
  await expect(settings(page).getByRole('heading', { name: 'Conversation export' })).toBeVisible()
})

test.describe('Recipes/Settings, Answer features', () => {
  test('the preview answer follows the feature switches', async ({ story, page }) => {
    await story.open('recipes-settings--features')
    const dialog = settings(page)
    const preview = dialog.getByRole('complementary', { name: 'Preview' })
    await expect(preview.getByText('Thought for 4s')).toBeVisible()
    await expect(preview.getByRole('list', { name: 'Suggested follow-ups' })).toBeVisible()

    await dialog.getByRole('switch', { name: /^Reasoning/ }).click()
    await expect(preview.getByText('Thought for 4s')).toHaveCount(0)
    await dialog.getByRole('switch', { name: /^Sources and citations/ }).click()
    await expect(preview.getByRole('group', { name: 'Sources' })).toHaveCount(0)
    await dialog.getByRole('switch', { name: /^Follow-up suggestions/ }).click()
    await expect(preview.getByRole('list', { name: 'Suggested follow-ups' })).toHaveCount(0)

    await dialog.getByRole('button', { name: 'Reset to defaults' }).click()
    await expect(preview.getByText('Thought for 4s')).toBeVisible()
    await expect(preview.getByRole('group', { name: 'Sources' })).toBeVisible()
  })

  test('the conversation map is off until switched on, and then offers its two styles', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--features')
    const dialog = settings(page)
    const map = dialog.getByRole('switch', { name: /^Conversation map/ })
    const styles = dialog.getByRole('radiogroup', { name: 'Map style' })
    await expect(map).not.toBeChecked()
    await expect(styles).toHaveCount(0)

    await map.click()
    await expect(styles).toBeVisible()
    await expect(styles.getByRole('radio', { name: 'Hover corner' })).toBeChecked()
    await styles.getByRole('radio', { name: 'Outline' }).click()
    await expect(styles.getByRole('radio', { name: 'Outline' })).toBeChecked()

    // Reset takes the switch and the style back together.
    await dialog.getByRole('button', { name: 'Reset to defaults' }).click()
    await expect(map).not.toBeChecked()
    await map.click()
    await expect(styles.getByRole('radio', { name: 'Hover corner' })).toBeChecked()
  })

  test('the queue style sits under the queue switch, and goes with its switch and Reset', async ({
    story,
    page,
  }) => {
    await story.open('recipes-settings--features')
    const dialog = settings(page)
    const queue = dialog.getByRole('switch', { name: /^Send follow-ups during a reply/ })
    const styles = dialog.getByRole('radiogroup', { name: 'Queue style' })
    await expect(queue).toBeChecked()
    await expect(styles.getByRole('radio', { name: 'Advanced' })).toBeChecked()

    await styles.getByRole('radio', { name: 'Simple' }).click()
    await expect(styles.getByRole('radio', { name: 'Simple' })).toBeChecked()

    await queue.click()
    await expect(styles).toHaveCount(0)
    await queue.click()
    await expect(styles.getByRole('radio', { name: 'Simple' })).toBeChecked()

    await dialog.getByRole('button', { name: 'Reset to defaults' }).click()
    await expect(styles.getByRole('radio', { name: 'Advanced' })).toBeChecked()
  })

  test('switching section swaps the pane and the reset', async ({ story, page }) => {
    await story.open('recipes-settings--default')
    const dialog = settings(page)
    await dialog.getByRole('tab', { name: 'Answer features' }).click()
    await expect(dialog.getByRole('heading', { name: 'Answer features' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Reset to defaults' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Reset appearance' })).toHaveCount(0)
  })

  test('below 900px the list becomes a row of tabs above the pane', async ({ story, page }) => {
    await page.setViewportSize({ width: 834, height: 1112 })
    await story.open('recipes-settings--features')
    const dialog = settings(page)
    const look = await dialog.getByRole('tab', { name: 'Profile and look' }).boundingBox()
    const features = await dialog.getByRole('tab', { name: 'Answer features' }).boundingBox()
    const heading = await dialog.getByRole('heading', { name: 'Answer features' }).boundingBox()
    expect(Math.abs(look!.y - features!.y)).toBeLessThan(2)
    expect(features!.x).toBeGreaterThan(look!.x)
    expect(heading!.y).toBeGreaterThan(features!.y + features!.height)
    await expect(dialog.getByText('Saved on this device.', { exact: false })).toBeHidden()
  })
})
