import type { Locator } from '@playwright/test'
import { expect, test } from '../../../tests/story'

test.describe('Heatmap', () => {
  test('is a chart named by its label, a cell a value', async ({ story, page }) => {
    const root = await story.open('components-heatmap--default')
    await expect(
      page.getByRole('group', { name: 'Tickets opened by weekday and hour' }),
    ).toBeVisible()
    await expect(root.locator('[data-row]')).toHaveCount(7 * 12)
  })

  test('a busier cell is drawn stronger than a quieter one', async ({ story }) => {
    const root = await story.open('components-heatmap--default')
    const alpha = (row: string, column: string) =>
      root.locator(`[data-row="${row}"][data-column="${column}"]`).evaluate((el) => {
        // Chromium resolves color-mix to a colour with an alpha: oklab(… / a) or rgba(…, a).
        const m = /[/,]\s*([\d.]+)\)$/.exec(getComputedStyle(el).backgroundColor)
        return m ? Number(m[1]) : 1
      })
    const peak = await alpha('Tue', '10:00')
    const quiet = await alpha('Sun', '02:00')
    expect(peak).toBeGreaterThan(quiet * 4)
  })

  test('describes the cell under the pointer', async ({ story, page }) => {
    const root = await story.open('components-heatmap--default')
    await root.locator('[data-row="Tue"][data-column="10:00"]').hover()
    const tip = page.locator('[data-tooltip]')
    await expect(tip).toContainText('Tue · 10:00')
    await expect(tip).toContainText('37 tickets')
  })

  test('keeps the tooltip inside the chart at its right edge', async ({ story, page }) => {
    const root = await story.open('components-heatmap--default')
    await root.locator('[data-row="Mon"][data-column="22:00"]').hover()
    const plot = (await page.getByRole('group').boundingBox())!
    const tip = (await page.locator('[data-tooltip]').boundingBox())!
    expect(tip.x + tip.width).toBeLessThanOrEqual(plot.x + plot.width + 1)
  })

  test('steps through the cells from the keyboard', async ({ story, page }) => {
    await story.open('components-heatmap--default')
    await page.getByRole('group').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[aria-live]')).toContainText('Tue · 00:00')
    await page.keyboard.press('End')
    await expect(page.locator('[aria-live]')).toContainText('Tue · 22:00')
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-tooltip]')).toHaveCount(0)
  })

  test('outlines a cell with no value, and says so', async ({ story, page }) => {
    const root = await story.open('components-heatmap--percentages')
    const missing = root.locator('[data-row="Prompt v3"][data-column="Citations"]')
    await expect(missing).toHaveCSS('border-top-style', 'dashed')
    await missing.hover()
    await expect(page.locator('[data-tooltip]')).toContainText('No data')
    await expect(root.locator('[data-scale]')).toHaveText(/0\s*100%/)
  })

  /** Where each hour label's text starts and ends, left to right, once the chart is drawn. */
  const hourLabels = async (root: Locator) => {
    // evaluateAll doesn't wait, and the story's root can be marked before the chart renders.
    await expect(root.locator('[data-column]').first()).toBeVisible()
    return root.locator('[role="group"] > span').evaluateAll((spans) =>
      spans
        .filter((s) => /^\d\d$/.test(s.textContent ?? ''))
        .map((s) => {
          const range = document.createRange()
          range.selectNodeContents(s)
          const box = range.getBoundingClientRect()
          return { text: s.textContent, left: box.left, right: box.right }
        }),
    )
  }

  test('labels every column when there is room', async ({ story }) => {
    const root = await story.open('components-heatmap--many-columns')
    expect(await hourLabels(root)).toHaveLength(24)
  })

  test('thins the column labels in a narrow chart, never running them together', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    const root = await story.open('components-heatmap--many-columns')
    const labels = await hourLabels(root)
    expect(labels.length).toBeLessThan(24)
    expect(labels.at(-1)?.text).toBe('23')
    for (let i = 1; i < labels.length; i++) {
      expect(labels[i].left).toBeGreaterThan(labels[i - 1].right)
    }
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-heatmap--empty')
    const empty = page.getByRole('group', { name: 'Tickets opened by weekday and hour' })
    await expect(empty).toHaveText('No tickets this week')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})
