import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

const id = (name: string) => `chat-components-sourcepicker--${name}`
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Choose sources' })

test.describe('SourcePicker', () => {
  test('says what is read; picks narrow it, and one press reads everything again', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'All sources' }).click()
    const picker = dialog(page)
    await expect(picker.getByRole('checkbox')).toHaveCount(6)
    await expect(picker.getByText('API · Not synced since Nov 23')).toBeVisible()
    await expect(picker.getByRole('checkbox', { name: /Release notes/ })).toBeDisabled()
    await picker.getByRole('checkbox', { name: /Vendor contracts/ }).check()
    await expect(page.getByRole('button', { name: 'Vendor contracts', exact: true })).toBeVisible()
    await picker.getByRole('checkbox', { name: /Pricing sheets API/ }).check()
    await expect(page.getByRole('button', { name: '2 sources', exact: true })).toBeVisible()
    await expect(picker.getByText('498 documents in scope')).toBeVisible()
    await page.getByRole('button', { name: 'Read all sources again' }).click()
    await expect(page.getByRole('button', { name: 'All sources' })).toBeVisible()
  })

  test('dates narrow it too, and custom dates ask for both ends', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'All sources' }).click()
    const picker = dialog(page)
    await picker.getByRole('button', { name: '30 days' }).click()
    await expect(page.getByRole('button', { name: 'All sources, last 30 days' })).toBeVisible()
    await picker.getByRole('button', { name: 'Custom' }).click()
    await picker.getByLabel('From').fill('2026-11-01')
    await picker.getByLabel('To').fill('2026-11-24')
    await expect(page.getByRole('button', { name: 'All sources, Nov 1 to Nov 24' })).toBeVisible()
  })

  test('searches a short list itself, by name or kind', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'All sources' }).click()
    const find = dialog(page).getByRole('textbox', { name: 'Find a source' })
    await find.fill('website')
    await expect(dialog(page).getByRole('checkbox')).toHaveCount(2)
    await find.fill('zzz')
    await expect(
      dialog(page).getByText('No source matches “zzz”. Try part of a name.'),
    ).toBeVisible()
  })

  test('has no way to further filters unless the app gives one', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'All sources' }).click()
    await expect(dialog(page).getByRole('button', { name: 'All filters' })).toHaveCount(0)
    await story.open(id('with-all-filters'))
    await page.getByRole('button', { name: 'All sources' }).click()
    await dialog(page).getByRole('button', { name: 'All filters' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await expect(page.getByText('The app’s full filters open here.')).toBeVisible()
  })

  test('says when filters set elsewhere are on', async ({ story, page }) => {
    await story.open(id('other-filters-on'))
    await expect(page.getByRole('button', { name: 'All sources +1 filter' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Read all sources again' })).toBeVisible()
  })

  test('Escape closes it and hands focus back', async ({ story, page }) => {
    await story.open(id('default'))
    const button = page.getByRole('button', { name: 'All sources' })
    await button.click()
    await dialog(page).getByRole('textbox').press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test('a long list: what was used lately, then the first matches', async ({ story, page }) => {
    await story.open(id('long-list'))
    await page.getByRole('button', { name: 'All sources' }).click()
    const picker = dialog(page)
    await expect(picker.getByRole('heading', { name: 'Used lately' })).toBeVisible()
    await expect(picker.getByText('20,412 in all')).toBeVisible()
    await picker.getByRole('textbox').fill('contract')
    await expect(picker.getByRole('status')).toHaveText('Searching…')
    await expect(picker.getByText('Showing 50 of 5,103')).toBeVisible()
    await expect(picker.getByRole('checkbox')).toHaveCount(50)
  })

  test('a long list: the search itself becomes one filter', async ({ story, page }) => {
    await story.open(id('long-list'))
    await page.getByRole('button', { name: 'All sources' }).click()
    const picker = dialog(page)
    await picker.getByRole('checkbox', { name: /Northwind · Invoices 2026/ }).check()
    await picker.getByRole('textbox').fill('contract')
    await picker.getByRole('button', { name: 'Use “contract” as a filter · 5,103 sources' }).click()
    await expect(page.getByRole('button', { name: 'Matching “contract” + 1' })).toBeVisible()
    const picked = picker.getByRole('group', { name: 'Picked' })
    await expect(picked).toContainText('Name contains')
    await picked.getByRole('button', { name: /Remove Name contains/ }).click()
    await expect(
      page.getByRole('button', { name: 'Northwind · Invoices 2026', exact: true }),
    ).toBeVisible()
  })

  for (const [width, height] of [
    [1440, 900],
    [1024, 700],
    [390, 740],
  ]) {
    test(`from a docked composer it stays inside a ${width} × ${height} window`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await story.open(id('in-composer'))
      const button = page.getByRole('button', { name: 'All sources' })
      await button.scrollIntoViewIfNeeded()
      await button.click()
      await expect(dialog(page)).toBeVisible()
      const box = (await dialog(page).boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(box.y + box.height).toBeLessThanOrEqual(height)
    })
  }
})
