import { expect, test } from '../../../tests/story'

test.describe('PageBand', () => {
  test('the Details link opens the strip, and a figure filters', async ({ story, page }) => {
    await story.open('components-page-band--default')
    const link = page.getByRole('button', { name: /5 need a look/ })
    await expect(link).toHaveText(/Show details/)
    await expect(link).toHaveAttribute('aria-expanded', 'false')
    await link.click()
    await expect(link).toHaveAttribute('aria-expanded', 'true')
    await expect(link).toHaveText(/Hide details/)
    const strip = page.getByRole('group', { name: 'Tenants details' })
    await expect(strip).toBeVisible()
    await expect(strip.getByRole('button')).toHaveCount(3)
    await link.press('Enter')
    await expect(strip).toBeHidden()
  })

  test('the actions sit on the right of the title, on one row', async ({ story, page }) => {
    await story.open('components-page-band--default')
    const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const add = (await page.getByRole('button', { name: 'Add a tenant' }).boundingBox())!
    expect(add.x).toBeGreaterThan(title.x + title.width)
  })

  test('the first card lifts over the bottom of the band', async ({ story, page }) => {
    await story.open('components-page-band--default')
    const band = (await page.locator('header').first().boundingBox())!
    const card = (await page.getByRole('region', { name: 'All tenants' }).boundingBox())!
    expect(card.y).toBeLessThan(band.y + band.height)
    expect(card.y).toBeGreaterThan(band.y + band.height - 60)
  })

  test('both actions stay legible on the dark band', async ({ story, page }) => {
    await story.open('components-page-band--dark', { mode: 'dark' })
    const bg = await page
      .getByRole('button', { name: 'Add a tenant' })
      .evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg).toBe('rgb(255, 255, 255)')
    const ink = await page
      .getByRole('button', { name: 'Import from CSV' })
      .evaluate((el) => getComputedStyle(el).color)
    expect(ink).toBe('rgb(255, 255, 255)')
  })

  test('on a narrow screen the actions wrap and the strip folds to two columns', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 600, height: 900 })
    await story.open('components-page-band--details-open')
    const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const add = (await page.getByRole('button', { name: 'Add a tenant' }).boundingBox())!
    expect(add.y).toBeGreaterThan(title.y + title.height)
    const figures = page.getByRole('group', { name: 'Tenants details' }).locator(':scope > *')
    const first = (await figures.nth(0).boundingBox())!
    const third = (await figures.nth(2).boundingBox())!
    expect(third.y).toBeGreaterThan(first.y)
  })

  test('renders without errors', async ({ story }) => {
    for (const id of ['default', 'details-open', 'nothing-needs-anyone', 'title-only', 'dark']) {
      await story.open(`components-page-band--${id}`)
    }
    expect(story.errors).toEqual([])
  })

  test('the footer row sits inside the band, under the title, above the body', async ({
    story,
    page,
  }) => {
    await story.open('components-page-band--with-footer')
    const band = (await page.locator('header').first().boundingBox())!
    const title = (await page.getByRole('heading', { level: 1 }).boundingBox())!
    const footer = (await page.locator('[data-page-band-footer]').boundingBox())!
    expect(footer.y).toBeGreaterThan(title.y + title.height)
    expect(footer.y + footer.height).toBeLessThanOrEqual(band.y + band.height)
    await expect(page.getByRole('navigation', { name: 'Sections on this page' })).toBeVisible()
  })

  test('the band is a gradient that starts at exactly the top bar’s colour, in light and dark', async ({
    story,
    page,
  }) => {
    const fill = () =>
      page
        .locator('header')
        .first()
        .evaluate((node) => getComputedStyle(node).backgroundImage)
    await story.open('components-page-band--default')
    expect(await fill()).toMatch(/^linear-gradient\(rgb\(0, 42, 82\)/)
    await story.open('components-page-band--dark', { mode: 'dark' })
    expect(await fill()).toMatch(/^linear-gradient\(rgb\(10, 36, 64\)/)
  })

  test('the glass has waves by default, a pool with glass="pool", and is absent when flat', async ({
    story,
    page,
  }) => {
    const kind = () =>
      page
        .locator('header [data-glass-dots]')
        .evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.glassDots))
    await story.open('components-page-band--default')
    expect(await kind()).toEqual(['waves'])
    await story.open('components-page-band--pool')
    expect(await kind()).toEqual(['pool'])
    await story.open('components-page-band--flat')
    expect(await kind()).toEqual([])
    const flat = await page
      .locator('header')
      .first()
      .evaluate((node) => getComputedStyle(node).backgroundColor)
    expect(flat).toBe('rgb(0, 42, 82)')
  })

  test('the waves light both sides, leave the center quiet, and respect reduced motion', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await story.open('components-page-band--default', { mode: 'dark', palette: 'graphite' })
    const canvas = page.locator('header canvas[data-glass-dots="waves"]')
    const pixels = () =>
      canvas.evaluate((element: HTMLCanvasElement) => {
        const { width, height } = element
        const data = element.getContext('2d')!.getImageData(0, 0, width, height).data
        const sums = [0, 0, 0]
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++)
            sums[Math.min(2, Math.floor((x * 3) / width))] += data[(y * width + x) * 4 + 3]
        return sums
      })
    await expect.poll(async () => (await pixels())[0]).toBeGreaterThan(0)
    const initial = await pixels()
    expect(initial[2]).toBeGreaterThan(0)
    expect(initial[1]).toBeLessThan(initial[0] / 10)
    await page.waitForTimeout(500)
    expect(await pixels()).toEqual(initial)
    for (const palette of ['default', 'classic', 'deep', 'graphite'] as const) {
      await story.open('components-page-band--default', { mode: 'dark', palette })
      expect(
        await page
          .locator('header')
          .first()
          .evaluate((element) =>
            getComputedStyle(element).getPropertyValue('--glass-band-lift-dark').trim(),
          ),
      ).toBe('4%')
    }
  })

  test('the glass does not take a click, and the actions stay pressable', async ({
    story,
    page,
  }) => {
    await story.open('components-page-band--pool')
    await page.getByRole('button', { name: 'Add a tenant' }).click()
    await page.getByRole('button', { name: /5 need a look/ }).click()
    await expect(page.getByRole('group', { name: 'Tenants details' })).toBeVisible()
  })

  test('the pool follows the pointer over the band, and rests when motion is reduced', async ({
    story,
    page,
  }) => {
    const centre = () =>
      page
        .locator('header')
        .first()
        .locator('..')
        .evaluate((node) => node.style.getPropertyValue('--glass-x'))
    // Motion is reduced here by default (playwright.config.ts): the pool stays put.
    await story.open('components-page-band--pool')
    const band = (await page.locator('header').first().boundingBox())!
    await page.mouse.move(band.x + 20, band.y + 40)
    await page.waitForTimeout(300)
    expect(await centre()).toBe('63.8%')

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open('components-page-band--pool')
    await page.mouse.move(band.x + 20, band.y + 40)
    await expect.poll(async () => parseFloat(await centre())).toBeLessThan(15)
    await page.mouse.move(band.x + band.width - 20, band.y + 40)
    await expect.poll(async () => parseFloat(await centre())).toBeGreaterThan(85)
  })

  test('the pool is also steered from the page that lifts over the band', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open('components-page-band--pool')
    const card = (await page.getByRole('region', { name: 'All tenants' }).boundingBox())!
    await page.mouse.move(card.x + card.width - 20, card.y + 20)
    await expect
      .poll(async () =>
        parseFloat(
          await page
            .locator('header')
            .first()
            .locator('..')
            .evaluate((node) => node.style.getPropertyValue('--glass-x')),
        ),
      )
      .toBeGreaterThan(85)
  })

  test('the corner pulses, and stands still under reduced motion', async ({ story, page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open('components-page-band--corner')
    const running = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('header [data-layer]')].map((e) => e.getAnimations().length),
      )
    expect(await running()).toEqual([1, 1, 1])
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect.poll(running).toEqual([0, 0, 0])
  })

  test('the centred band that grows with the window carries the glass to its bottom corner', async ({
    story,
    page,
  }) => {
    await story.open('components-page-band--middle')
    const band = (await page.locator('header').first().boundingBox())!
    const dots = (await page.locator('header [data-glass-dots]').boundingBox())!
    expect([dots.x, dots.y, dots.width, dots.height]).toEqual([
      band.x,
      band.y,
      band.width,
      band.height,
    ])
  })
})
