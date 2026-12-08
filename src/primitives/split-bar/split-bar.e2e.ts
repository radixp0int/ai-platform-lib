import { expect, test } from '../../../tests/story'

test.describe('SplitBar', () => {
  test('names the bar by its figures and repeats them in a legend', async ({ story, page }) => {
    await story.open('primitives-split-bar--default')
    await expect(
      page.getByRole('img', { name: '412 helpful, 31 not helpful, 186 not rated' }),
    ).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(3)
  })

  test('keeps a sliver wide enough to see', async ({ story }) => {
    const root = await story.open('primitives-split-bar--sliver')
    const failed = (await root.locator('[data-part="Failed"]').boundingBox())!
    expect(failed.width).toBeGreaterThan(4)
  })

  test('writes figures the way format says', async ({ story, page }) => {
    await story.open('primitives-split-bar--formatted')
    await expect(page.getByRole('img', { name: '38 GB used, 12 GB free' })).toBeVisible()
  })
})

test.describe('With nothing to split', () => {
  test('draws an empty track and says so', async ({ story, page }) => {
    await story.open('primitives-split-bar--empty')
    await expect(page.locator('[data-empty]')).toHaveText('No answers rated yet')
    await expect(page.locator('[data-part]')).toHaveCount(0)
  })
})
