import { expect, test } from '../../../tests/story'

test.describe('CopyMenuButton', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  })

  test('it copies the one that is chosen', async ({ story, page }) => {
    await story.open('primitives-copymenubutton--playground')
    await page.getByRole('button', { name: 'Copy' }).click()
    await page.getByRole('menuitem', { name: 'Copy link' }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'https://example.com/tenants/tnt_8f42c19b',
    )
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Copied' })).toBeFocused()
  })

  test('it can be worked from the keyboard', async ({ story, page }) => {
    await story.open('primitives-copymenubutton--playground')
    await page.getByRole('button', { name: 'Copy' }).press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Copy ID' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Copy' })).toBeFocused()
  })
})
