import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

const id = (name: string) => `workflows-components-run-dock--${name}`
const dock = (page: Page) => page.getByRole('group', { name: 'Run progress' })
const progress = (page: Page) => dock(page).getByRole('button', { name: /stage \d+ of \d+/ })
const attention = (page: Page) => dock(page).getByRole('button', { name: /Needs approval/ })

test.describe('RunDock', () => {
  test('says where the run is and what needs a look, with nothing open', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await expect(progress(page)).toHaveAccessibleName('Approve · stage 4 of 5')
    await expect(attention(page)).toHaveAccessibleName('1 Needs approval 1 Error')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('the run sheet lists the stages and facts; Close hands focus back', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await progress(page).click()
    await expect(progress(page)).toHaveAttribute('aria-expanded', 'true')
    const sheet = page.getByRole('dialog', { name: 'Run 4821 · Vendor contract review' })
    await expect(sheet.getByRole('list', { name: 'Stages' }).getByRole('listitem')).toHaveCount(5)
    await expect(sheet.locator('[aria-current="step"]')).toContainText('Waiting on Dana W.')
    await expect(sheet.getByRole('term').first()).toHaveText('Vendor')
    await sheet.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(progress(page)).toBeFocused()
  })

  test('one sheet at a time, and Escape closes it', async ({ story, page }) => {
    await story.open(id('run-sheet'))
    await attention(page).click()
    await expect(page.getByRole('dialog')).toHaveCount(1)
    const sheet = page.getByRole('dialog', { name: 'Needs attention' })
    await expect(sheet.getByRole('list', { name: 'Errors' })).toContainText('portal.notify failed')
    await sheet.getByRole('button', { name: 'Review' }).focus()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(attention(page)).toBeFocused()
  })

  test('a sheet sits above the pill and inside the canvas', async ({ story, page }) => {
    await story.open(id('attention-sheet'))
    const sheet = (await page.getByRole('dialog').boundingBox())!
    const pill = (await dock(page).boundingBox())!
    expect(sheet.y + sheet.height).toBeLessThanOrEqual(pill.y)
    expect(sheet.y).toBeGreaterThanOrEqual(0)
  })

  test('with nothing to look at there is one button', async ({ story, page }) => {
    await story.open(id('nothing-to-look-at'))
    await expect(dock(page).getByRole('button')).toHaveCount(1)
  })

  test('a narrow canvas drops the words but keeps their names', async ({ story, page }) => {
    await story.open(id('narrow'))
    await expect(attention(page)).toHaveAccessibleName('1 Needs approval 1 Error')
    const pill = (await dock(page).boundingBox())!
    expect(pill.width).toBeLessThanOrEqual(384)
  })
})
