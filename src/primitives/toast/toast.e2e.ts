import { expect, test } from '../../../tests/story'

test.describe('Toast', () => {
  test('the message is a status, at the bottom right', async ({ story }) => {
    const root = await story.open('primitives-toast--playground')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('Sync started for Pricing sheets API')
    await expect(toast).toHaveCSS('position', 'fixed')
    await expect(toast).toHaveCSS('right', '24px')
    await expect(toast).toHaveCSS('bottom', '24px')
  })

  test('an action sits beside the message and can be pressed', async ({ story }) => {
    for (const id of ['with-undo', 'corner-with-action']) {
      const root = await story.open(`primitives-toast--${id}`)
      await root.getByRole('status').getByRole('button', { name: 'Undo' }).click()
    }
  })

  test('it says what a button did, then goes', async ({ story }) => {
    const root = await story.open('primitives-toast--from-a-button')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('')
    await root.getByRole('button', { name: 'Download' }).click()
    await expect(toast).toHaveText('Downloaded sources.csv · 14 rows')
    await expect(toast).toHaveText('', { timeout: 4000 })
  })

  test('the bottom status is exposed before its first message', async ({ story }) => {
    const root = await story.open('primitives-toast--from-a-bottom-button')
    const toast = root.getByRole('status')
    await expect(toast).toHaveText('')
    await expect(toast).toHaveCSS('opacity', '0')
    await root.getByRole('button', { name: 'Download' }).click()
    await expect(toast).toHaveText('Downloaded sources.csv · 14 rows')
    await expect(toast).toHaveText('', { timeout: 4000 })
  })

  test('a compact notification can retry a failed operation', async ({ story }) => {
    const root = await story.open('primitives-toast--compact-notifications')
    await root.getByRole('button', { name: 'Simulate failure' }).click()
    await expect(root.getByText('Uploading document…')).toBeVisible()
    await expect(root.getByText('Upload failed')).toBeVisible()
    const toaster = root.locator('.ui-toaster--compact')
    await expect(toaster).toHaveCount(1)
    await toaster.getByRole('button', { name: 'Retry' }).click()
    await expect(root.getByText('Pricing sheets.pdf uploaded')).toBeVisible()
  })

  test('a persistent notification has a title, description, and a close button', async ({
    story,
    page,
  }) => {
    const root = await story.open('primitives-toast--notification-settings')
    await root.getByRole('button', { name: 'Show persistent notification' }).click()
    const notification = root.locator('[data-sonner-toast]').filter({ hasText: 'Upload failed' })
    await expect(
      notification.getByText('The document could not be uploaded. Check your connection.'),
    ).toBeVisible()
    await page.waitForTimeout(4500)
    await expect(notification).toBeVisible()
    const close = notification.getByRole('button', { name: 'Close toast' })
    await expect(close).toBeVisible()
    await close.click()
    await expect(notification).not.toBeVisible()
  })

  test('error details expand within the notification', async ({ story }) => {
    const root = await story.open('primitives-toast--error-with-details')
    await root.getByRole('button', { name: 'Show error with details' }).click()
    const details = root.getByText(
      'The connection timed out. Your document is still available to retry.',
    )
    await expect(details).not.toBeVisible()
    await root.getByText('Show details', { exact: true }).click()
    await expect(details).toBeVisible()
    await root.getByRole('button', { name: 'Retry' }).click()
    await expect(root.getByText('Upload started again')).toBeVisible()
  })

  test('status toasts share an Alert surface and use distinct icon colors in both themes', async ({
    story,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      const root = await story.open('primitives-toast--status-colors', { mode })
      for (const name of ['Success', 'Warning', 'Error', 'Information']) {
        await root.getByRole('button', { name, exact: true }).click()
      }
      const toasts = root.locator('[data-sonner-toast][data-styled="true"]')
      await expect(toasts).toHaveCount(4)
      const backgrounds = await toasts.evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).backgroundColor),
      )
      const icons = await toasts
        .locator('[data-icon]')
        .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).color))
      expect(new Set(backgrounds).size).toBe(1)
      expect(new Set(icons).size).toBe(4)
      const offsets = await toasts.locator('[data-icon]').evaluateAll((elements) =>
        elements.map((element) => {
          const tile = element.getBoundingClientRect()
          const icon = element.querySelector('svg')!.getBoundingClientRect()
          return Math.abs(tile.x + tile.width / 2 - (icon.x + icon.width / 2))
        }),
      )
      for (const offset of offsets) expect(offset).toBeLessThanOrEqual(1)
    }
  })

  test('icon alignment switches between the top and the vertical center', async ({ story }) => {
    const root = await story.open('primitives-toast--icon-alignment')
    await root.getByRole('button', { name: 'Show notification' }).click()
    const tile = root.locator('[data-sonner-toast][data-styled="true"] [data-icon]')
    await expect(tile).toHaveCSS('align-self', 'flex-start')
    await root.getByRole('button', { name: 'Center icon vertically' }).click()
    await expect(tile).toHaveCSS('align-self', 'center')
    await root.getByRole('button', { name: 'Align icon to top' }).click()
    await expect(tile).toHaveCSS('align-self', 'flex-start')
  })
})
