import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'

const motion = (page: Page) => page.emulateMedia({ reducedMotion: 'no-preference' })
const plain = '[aria-hidden="true"].flex.flex-col.gap-4'

test.describe('LoadingScreen', () => {
  test('the band says what is loading, as a status', async ({ story, page }) => {
    await story.open('components-loading-screen--default')
    await expect(page.getByRole('heading', { level: 1, name: 'Insights' })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Loading Insights…')
  })

  test('a host that does not know what it is loading still says something', async ({
    story,
    page,
  }) => {
    await story.open('components-loading-screen--without-a-name')
    await expect(page.getByRole('heading', { level: 1, name: 'Loading' })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Getting things ready…')
  })

  test('a trail is drawn when the host gives one', async ({ story, page }) => {
    await story.open('components-loading-screen--with-a-trail')
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Measure')
  })

  test('it is busy, and the skeleton under the band says nothing', async ({ story, page }) => {
    await story.open('components-loading-screen--default')
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
    const skeleton = page.locator(plain)
    await expect(skeleton).toBeVisible()
    expect(await skeleton.innerText()).toBe('')
  })

  test('the plain skeleton lifts over the band: two cards side by side, and a wide one', async ({
    story,
    page,
  }) => {
    await story.open('components-loading-screen--default')
    const band = (await page.locator('header').first().boundingBox())!
    const rows = page.locator(`${plain} > div`)
    const pair = rows.nth(0).locator(':scope > div')
    await expect(pair).toHaveCount(2)
    const left = (await pair.nth(0).boundingBox())!
    const right = (await pair.nth(1).boundingBox())!
    expect(left.y).toBeLessThan(band.y + band.height)
    expect(right.x).toBeGreaterThan(left.x + left.width - 1)
    expect(left.height).toBe(168)
    expect((await rows.nth(1).boundingBox())!.height).toBe(200)
  })

  test('the skeleton is still: nothing in it animates, even with motion allowed', async ({
    story,
    page,
  }) => {
    await motion(page)
    await story.open('components-loading-screen--default')
    const running = await page.evaluate(
      (selector) => document.querySelector(selector)!.getAnimations({ subtree: true }).length,
      plain,
    )
    expect(running).toBe(0)
  })

  test('the dots pulse about every 4, 6 and 8 s, twice as fast as on a settled band', async ({
    story,
    page,
  }) => {
    await motion(page)
    await story.open('components-loading-screen--default')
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
    await story.open('components-loading-screen--default')
    const samples = await page.evaluate(async () => {
      const root = document.querySelector('header')!.parentElement!
      const out: number[] = []
      for (let i = 0; i < 44; i++) {
        out.push(parseFloat(root.style.getPropertyValue('--glass-x')))
        await new Promise((done) => setTimeout(done, 100))
      }
      return out
    })
    // Off the left edge, then right across the band, off the right edge, then round again.
    expect(Math.min(...samples)).toBeLessThan(5)
    expect(Math.max(...samples)).toBeGreaterThan(95)
    expect(
      samples.filter((x, i) => i > 0 && x < samples[i - 1] - 50).length,
    ).toBeGreaterThanOrEqual(1)
    const rising = samples.filter((x, i) => i > 0 && x > samples[i - 1]).length
    expect(rising).toBeGreaterThan(samples.length * 0.8)
  })

  test('the pointer does not steer it while it loads', async ({ story, page }) => {
    await motion(page)
    await story.open('components-loading-screen--default')
    const band = (await page.locator('header').first().boundingBox())!
    await page.mouse.move(band.x + 10, band.y + 40)
    const moved = await page.evaluate(async () => {
      const root = document.querySelector('header')!.parentElement!
      const read = () => parseFloat(root.style.getPropertyValue('--glass-x'))
      const before = read()
      await new Promise((done) => setTimeout(done, 300))
      return Math.abs(read() - before)
    })
    // Not pinned to the pointer at the far left: it carried on.
    expect(moved).toBeGreaterThan(3)
  })

  test('under reduced motion nothing moves: a still pool, still dots, the same words', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await story.open('components-loading-screen--default')
    const state = await page.evaluate(() => {
      const root = document.querySelector('header')!.parentElement!
      const layers = [...document.querySelectorAll('header [data-layer]')]
      return {
        x: root.style.getPropertyValue('--glass-x'),
        y: root.style.getPropertyValue('--glass-y'),
        running: layers.map((layer) => layer.getAnimations().length),
        opacity: layers.map((layer) => getComputedStyle(layer).opacity),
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

  test('around a micro-frontend it shows after 300 ms, and goes when the remote arrives', async ({
    story,
    page,
  }) => {
    await story.open('components-loading-screen--while-a-micro-frontend-loads')
    await expect(page.getByRole('status')).toHaveText('Loading Insights…', { timeout: 2500 })
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
    await expect(page.getByRole('region', { name: 'Insights' })).toBeVisible({ timeout: 6000 })
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  })

  test('a remote that arrives within 300 ms never shows it', async ({ story, page }) => {
    await page.addInitScript(() => {
      const seen = { status: false }
      ;(window as unknown as { __seen: typeof seen }).__seen = seen
      new MutationObserver(() => {
        if (document.querySelector('#storybook-root [role="status"]')) seen.status = true
      }).observe(document, { subtree: true, childList: true })
    })
    await story.open('components-loading-screen--arrives-quickly')
    await expect(page.getByRole('region', { name: 'Insights' })).toBeVisible()
    await page.waitForTimeout(400)
    const seen = await page.evaluate(
      () => (window as unknown as { __seen: { status: boolean } }).__seen.status,
    )
    expect(seen).toBe(false)
  })

  test('with a delay it draws nothing until the delay has passed', async ({ story, page }) => {
    await story.open('components-loading-screen--delayed')
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(1)
    await expect(page.getByRole('status')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(0)
    await expect(page.getByRole('status')).toBeVisible({ timeout: 4000 })
  })

  test('in dark mode it is the dark band, with the dots', async ({ story, page }) => {
    await story.open('components-loading-screen--dark', { mode: 'dark' })
    const fill = await page
      .locator('header')
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundImage)
    expect(fill).toMatch(/^linear-gradient\(112deg, rgb\(10, 36, 64\)/)
    await expect(page.locator('header [data-glass-dots]')).toHaveAttribute('data-pace', 'busy')
  })

  test('a host with its own skeleton and band height draws those, and a ghost for its actions', async ({
    story,
    page,
  }) => {
    await story.open('components-loading-screen--own-skeleton')
    await expect(page.getByRole('heading', { level: 1, name: 'Chat history' })).toBeVisible()
    expect((await page.locator('header').first().boundingBox())!.height).toBe(175)
    await expect(page.locator('header .h-9.w-24')).toHaveCount(1)
    await expect(page.locator('[aria-hidden="true"].grid')).toBeVisible()
    await expect(page.locator(plain)).toHaveCount(0)
  })

  test('with no children it is the band alone', async ({ story, page }) => {
    await story.open('components-loading-screen--band-only')
    await expect(page.getByRole('status')).toBeVisible()
    await expect(page.locator(plain)).toHaveCount(0)
    await expect(page.locator('header .h-9.w-24')).toHaveCount(0)
  })

  test('renders without errors', async ({ story }) => {
    for (const id of [
      'default',
      'dark',
      'without-a-name',
      'with-a-trail',
      'while-a-micro-frontend-loads',
      'arrives-quickly',
      'delayed',
      'own-skeleton',
      'band-only',
    ]) {
      await story.open(`components-loading-screen--${id}`)
    }
    expect(story.errors).toEqual([])
  })
})
