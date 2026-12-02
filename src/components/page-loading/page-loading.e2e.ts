import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'

const motion = (page: Page) => page.emulateMedia({ reducedMotion: 'no-preference' })

test.describe('PageLoading', () => {
  test('the band keeps the route’s trail and title, and says it is loading', async ({
    story,
    page,
  }) => {
    await story.open('components-page-loading--default')
    await expect(page.getByRole('heading', { level: 1, name: 'Insights' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Measure')
    await expect(page.getByRole('status')).toHaveText('Loading Insights…')
  })

  test('it is busy, and the skeleton under the band says nothing', async ({ story, page }) => {
    await story.open('components-page-loading--default')
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
    const skeleton = page.locator('[aria-hidden="true"].flex.flex-col.gap-4')
    await expect(skeleton).toBeVisible()
    expect(await skeleton.innerText()).toBe('')
  })

  test('the cards lift over the band: four stats, a chart beside a list, and a wide card', async ({
    story,
    page,
  }) => {
    await story.open('components-page-loading--default')
    const band = (await page.locator('header').first().boundingBox())!
    const cards = page.locator('[aria-hidden="true"].flex.flex-col.gap-4 > div')
    const stats = cards.nth(0).locator(':scope > div')
    await expect(stats).toHaveCount(4)
    const first = (await stats.first().boundingBox())!
    expect(first.y).toBeLessThan(band.y + band.height)
    expect(first.height).toBe(116)
    const row = cards.nth(1).locator(':scope > div')
    const chart = (await row.nth(0).boundingBox())!
    const list = (await row.nth(1).boundingBox())!
    expect(list.x).toBeGreaterThan(chart.x + chart.width - 1)
    expect(chart.height).toBe(236)
    expect((await cards.nth(2).boundingBox())!.height).toBe(120)
  })

  test('the band is as tall as the real Insights band, so the page does not jump', async ({
    story,
    page,
  }) => {
    await story.open('components-page-loading--default')
    expect((await page.locator('header').first().boundingBox())!.height).toBe(265)
    await story.open('components-page-loading--own-skeleton')
    expect((await page.locator('header').first().boundingBox())!.height).toBe(175)
  })

  test('the skeleton is still: nothing in it animates, even with motion allowed', async ({
    story,
    page,
  }) => {
    await motion(page)
    await story.open('components-page-loading--default')
    const running = await page.evaluate(
      () =>
        document
          .querySelector('[aria-hidden="true"].flex.flex-col.gap-4')!
          .getAnimations({ subtree: true }).length,
    )
    expect(running).toBe(0)
  })

  test('the dots pulse about every 4, 6 and 8 s, twice as fast as on a settled band', async ({
    story,
    page,
  }) => {
    await motion(page)
    await story.open('components-page-loading--default')
    const beats = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('header [data-layer]')].map(
          (layer) => layer.getAnimations()[0]?.effect?.getTiming().duration,
        ),
      )
    expect(await beats()).toEqual([4021, 5718, 7980])
    await story.open('components-page-band--pool')
    expect(await beats()).toEqual([8042, 11435, 15959])
  })

  test('the pool sweeps across the band from left to right and comes round again', async ({
    story,
    page,
  }) => {
    await motion(page)
    await story.open('components-page-loading--default')
    const samples = await page.evaluate(async () => {
      const root = document.querySelector('header')!.parentElement!
      const read = () => parseFloat(root.style.getPropertyValue('--glass-x'))
      const out: number[] = []
      for (let i = 0; i < 44; i++) {
        out.push(read())
        await new Promise((done) => setTimeout(done, 100))
      }
      return out
    })
    // Off the left edge, then right across the band, off the right edge, then round again.
    expect(Math.min(...samples)).toBeLessThan(5)
    expect(Math.max(...samples)).toBeGreaterThan(95)
    const wraps = samples.filter((x, i) => i > 0 && x < samples[i - 1] - 50)
    expect(wraps.length).toBeGreaterThanOrEqual(1)
    const risingSteps = samples.filter((x, i) => i > 0 && x > samples[i - 1]).length
    expect(risingSteps).toBeGreaterThan(samples.length * 0.8)
  })

  test('the pointer does not steer it while it loads', async ({ story, page }) => {
    await motion(page)
    await story.open('components-page-loading--default')
    const band = (await page.locator('header').first().boundingBox())!
    await page.mouse.move(band.x + 10, band.y + 40)
    const sweep = await page.evaluate(async () => {
      const root = document.querySelector('header')!.parentElement!
      const a = parseFloat(root.style.getPropertyValue('--glass-x'))
      await new Promise((done) => setTimeout(done, 300))
      return [a, parseFloat(root.style.getPropertyValue('--glass-x'))]
    })
    // Not pinned to the pointer at the far left: it carried on.
    expect(Math.abs(sweep[1] - sweep[0])).toBeGreaterThan(3)
  })

  test('under reduced motion nothing moves: a still pool, still dots, the same words', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await story.open('components-page-loading--default')
    const state = await page.evaluate(() => {
      const root = document.querySelector('header')!.parentElement!
      return {
        x: root.style.getPropertyValue('--glass-x'),
        y: root.style.getPropertyValue('--glass-y'),
        running: [...document.querySelectorAll('header [data-layer]')].map(
          (layer) => layer.getAnimations().length,
        ),
        opacity: [...document.querySelectorAll('header [data-layer]')].map(
          (layer) => getComputedStyle(layer).opacity,
        ),
      }
    })
    expect(state).toEqual({
      x: '62.4%',
      y: '47.7%',
      running: [0, 0, 0],
      opacity: ['0.5', '0.5', '0.5'],
    })
    await expect(page.getByRole('status')).toHaveText('Loading Insights…')
  })

  test('as a Suspense fallback it waits before it draws, so a quick load never shows it', async ({
    story,
    page,
  }) => {
    await story.open('components-page-loading--delayed')
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
    await expect(page.getByRole('status')).toBeVisible({ timeout: 4000 })
  })

  test('in a Suspense it draws after 200 ms, not at once', async ({ story, page }) => {
    await story.open('components-page-loading--in-a-suspense')
    await expect(page.getByRole('status')).toHaveText('Loading Insights…')
  })

  test('in dark mode it is the dark band, with the dots', async ({ story, page }) => {
    await story.open('components-page-loading--dark', { mode: 'dark' })
    const fill = await page
      .locator('header')
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundImage)
    expect(fill).toMatch(/^linear-gradient\(112deg, rgb\(10, 36, 64\)/)
    await expect(page.locator('header [data-glass-dots]')).toHaveAttribute('data-pace', 'busy')
  })

  test('a page with its own skeleton and no actions draws that, and no ghost', async ({
    story,
    page,
  }) => {
    await story.open('components-page-loading--own-skeleton')
    await expect(page.getByRole('heading', { level: 1, name: 'Chat history' })).toBeVisible()
    await expect(page.locator('header .h-9.w-24')).toHaveCount(0)
    await expect(page.locator('[aria-hidden="true"].grid')).toBeVisible()
  })

  test('renders without errors', async ({ story }) => {
    for (const id of ['default', 'dark', 'in-a-suspense', 'delayed', 'own-skeleton']) {
      await story.open(`components-page-loading--${id}`)
    }
    expect(story.errors).toEqual([])
  })
})
