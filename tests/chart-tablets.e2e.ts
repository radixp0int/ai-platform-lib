import type { Page } from '@playwright/test'
import { expect, test } from './story'

// Every chart at the sizes a tablet reads it at, and by touch: a tablet has no
// hover, so a tap has to do what a pointer resting on a mark does.

/** An iPad held either way, and a small seven-inch tablet held upright. */
const TABLETS = [
  { name: 'tablet, landscape', width: 1024, height: 768 },
  { name: 'tablet, portrait', width: 768, height: 1024 },
  { name: 'small tablet', width: 600, height: 960 },
]

/** Each kind of chart as an answer in chat draws it, and a dashboard of filled tiles. */
const CHARTS = [
  'chat-charts--heatmap',
  'chat-charts--stacked-bar-chart',
  'chat-charts--bar-and-line-chart',
  'chat-charts--horizontal-bar-chart',
  'chat-charts--line-chart',
  'chat-charts--stacked-area-chart',
  'chat-charts--donut-chart',
  'chat-charts--grouped-scatter-chart',
  'components-chartkit--fill',
]

/**
 * Every label in a chart that runs past the chart's sides or over another
 * label on its line, and whether the page scrolls sideways.
 */
function crowding(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = []
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth)
      problems.push('the page scrolls sideways')
    for (const chart of document.querySelectorAll<HTMLElement>('[data-chart]')) {
      const box = chart.getBoundingClientRect()
      const texts = [...chart.querySelectorAll('span')]
        .filter(
          (el) =>
            !el.childElementCount &&
            el.textContent?.trim() &&
            !el.closest('[data-tooltip], .sr-only') &&
            getComputedStyle(el).visibility !== 'hidden',
        )
        .map((el) => {
          // The words' own box: a label wider than its slot runs out of it.
          const range = document.createRange()
          range.selectNodeContents(el)
          const clipped = getComputedStyle(el).textOverflow === 'ellipsis'
          return {
            text: el.textContent!.trim(),
            r: clipped ? el.getBoundingClientRect() : range.getBoundingClientRect(),
          }
        })
      for (const { text, r } of texts)
        if (r.left < box.left - 1 || r.right > box.right + 1)
          problems.push(`${chart.dataset.chart}: “${text}” runs past the chart`)
      texts.forEach((a, i) =>
        texts.slice(i + 1).forEach((b) => {
          const across = a.r.right > b.r.left + 0.5 && b.r.right > a.r.left + 0.5
          const along = a.r.bottom > b.r.top + 0.5 && b.r.bottom > a.r.top + 0.5
          if (across && along) problems.push(`${chart.dataset.chart}: “${a.text}” over “${b.text}”`)
        }),
      )
    }
    return problems
  })
}

for (const tablet of TABLETS) {
  test.describe(`Charts on a ${tablet.name} (${tablet.width}×${tablet.height})`, () => {
    test.use({ viewport: { width: tablet.width, height: tablet.height }, hasTouch: true })

    test('every chart fits, its labels clear of each other and of its edges', async ({
      story,
      page,
    }) => {
      for (const id of CHARTS) {
        await story.open(id)
        await expect(page.locator('[data-chart]').first()).toBeVisible()
        expect(await crowding(page), id).toEqual([])
      }
    })

    test('a tap shows a column’s tooltip, which stays until a tap outside', async ({
      story,
      page,
    }) => {
      await story.open('chat-charts--stacked-bar-chart')
      await page.locator('[data-column]').nth(2).tap()
      const tooltip = page.locator('[data-tooltip]')
      await expect(tooltip).toBeVisible()
      // Still there once the finger has lifted and left.
      await page.waitForTimeout(300)
      await expect(tooltip).toBeVisible()
      await page.locator('[data-column]').nth(4).tap()
      await expect(tooltip).toHaveCount(1)
      await page.touchscreen.tap(4, 4)
      await expect(tooltip).toHaveCount(0)
    })

    test('a tap on a line reads out its values, until a tap outside', async ({ story, page }) => {
      await story.open('chat-charts--line-chart')
      await page.locator('[data-chart="line"] svg').tap()
      const readout = page.locator('[data-chart="line"] [role="status"]')
      await expect(readout).toBeVisible()
      await page.waitForTimeout(300)
      await expect(readout).toBeVisible()
      await page.touchscreen.tap(4, 4)
      await expect(readout).toHaveCount(0)
    })

    test('a tap shows a slice’s, a point’s and a cell’s tooltip', async ({ story, page }) => {
      await story.open('chat-charts--donut-chart')
      const pie = page.locator('[data-chart="pie"] [role="group"]')
      const { width, height } = (await pie.boundingBox())!
      await pie.tap({ position: { x: width * 0.85, y: height * 0.5 } })
      await expect(page.locator('[data-tooltip]')).toBeVisible()

      await story.open('chat-charts--grouped-scatter-chart')
      await page.locator('[data-point]').first().tap()
      await expect(page.locator('[data-tooltip]')).toBeVisible()

      await story.open('chat-charts--heatmap')
      await page.locator('[data-row="Tue"][data-column="10:00"]').tap()
      await expect(page.locator('[data-tooltip]')).toContainText('Tue')
    })
  })
}

test.describe('Compact charts', () => {
  const plotHeight = (page: Page) =>
    page
      .locator('[data-chart="columns"] [role="group"]')
      .evaluate((el) => el.getBoundingClientRect().height)

  test('a chart narrower than 24rem draws compact; a wider one at full size', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await story.open('chat-charts--stacked-bar-chart')
    expect(await plotHeight(page)).toBe(160)
    // A small tablet in split view: the answer's column is under 24rem.
    await page.setViewportSize({ width: 400, height: 900 })
    await expect.poll(() => plotHeight(page)).toBe(128)
    await expect(page.locator('[data-chart="columns"] ul')).toHaveCSS('font-size', '11px')
    expect(await crowding(page)).toEqual([])
  })

  test('a compact UI draws compact charts at any width', async ({ story, page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await story.open('chat-charts--stacked-bar-chart', { density: 'compact' })
    expect(await plotHeight(page)).toBe(128)
    await story.open('chat-charts--heatmap', { density: 'compact' })
    await expect(page.locator('[data-row="Mon"]').first()).toHaveCSS('height', '20px')
  })
})
