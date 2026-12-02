import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'

/** How many pixels of a region are lifted off the navy around them: the dots, not the gradient. */
async function dotsIn(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = await page.screenshot({ clip })
  return page.evaluate(async (base64) => {
    const image = new Image()
    await new Promise((done) => {
      image.onload = done
      image.src = `data:image/png;base64,${base64}`
    })
    const canvas = new OffscreenCanvas(image.width, image.height)
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    // The band's own gradient moves the red channel by a handful; a dot by tens.
    let lowest = 255
    for (let i = 0; i < data.length; i += 4) lowest = Math.min(lowest, data[i])
    let lit = 0
    for (let i = 0; i < data.length; i += 4) if (data[i] - lowest > 12) lit++
    return lit
  }, png.toString('base64'))
}

const band = (page: Page) => page.locator('[data-glass-dots]').first().locator('..')

test.describe('GlassDots', () => {
  test('it is decoration: hidden from assistive technology, and the pointer goes through it', async ({
    story,
    page,
  }) => {
    await story.open('primitives-glassdots--corner')
    const dots = page.locator('[data-glass-dots]')
    await expect(dots).toHaveAttribute('aria-hidden', 'true')
    await expect(dots).toHaveCSS('pointer-events', 'none')
    // What is under the dots' box is the band's words, not the dots.
    const title = (await page.getByRole('heading', { name: 'Insights' }).boundingBox())!
    const topmost = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.tagName,
      [title.x + 4, title.y + title.height / 2],
    )
    expect(topmost).toBe('H2')
  })

  test('it fills the band and sits behind its words', async ({ story, page }) => {
    await story.open('primitives-glassdots--corner')
    const dots = (await page.locator('[data-glass-dots]').boundingBox())!
    const host = (await band(page).boundingBox())!
    expect([dots.x, dots.y, dots.width, dots.height]).toEqual([
      host.x,
      host.y,
      host.width,
      host.height,
    ])
    await expect(page.getByRole('heading', { name: 'Insights' })).toBeVisible()
  })

  test('the corner is lit toward the bottom right and flat at the top left', async ({
    story,
    page,
  }) => {
    await story.open('primitives-glassdots--corner')
    const box = (await band(page).boundingBox())!
    const patch = { width: 280, height: 90 }
    const topLeft = await dotsIn(page, { x: box.x + 8, y: box.y + 110, ...patch })
    const bottomRight = await dotsIn(page, {
      x: box.x + box.width - patch.width - 8,
      y: box.y + box.height - patch.height - 4,
      ...patch,
    })
    expect(topLeft).toBe(0)
    expect(bottomRight).toBeGreaterThan(20)
  })

  test('the pool is lit around its centre and flat far from it', async ({ story, page }) => {
    await story.open('primitives-glassdots--pool')
    const box = (await band(page).boundingBox())!
    const centre = box.x + box.width * 0.68
    const near = await dotsIn(page, { x: centre - 90, y: box.y + 100, width: 180, height: 110 })
    const far = await dotsIn(page, { x: box.x + 8, y: box.y + 100, width: 180, height: 110 })
    expect(near).toBeGreaterThan(15)
    expect(far).toBe(0)
  })

  test('in dark mode the dots are the same, on the dark panel’s gradient', async ({
    story,
    page,
  }) => {
    await story.open('primitives-glassdots--dark', { mode: 'dark' })
    const box = (await band(page).boundingBox())!
    const lit = await dotsIn(page, {
      x: box.x + box.width - 288,
      y: box.y + box.height - 94,
      width: 280,
      height: 90,
    })
    expect(lit).toBeGreaterThan(20)
  })

  test('each layer pulses on its own beat, and the corner beats faster than the pool', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const beats = async (id: string) => {
      await story.open(id)
      return page.evaluate(() =>
        [...document.querySelectorAll('[data-layer]')].map((layer) => {
          const runs = layer.getAnimations()
          return {
            layer: (layer as HTMLElement).dataset.layer,
            running: runs.length,
            duration: runs[0]?.effect?.getTiming().duration,
          }
        }),
      )
    }
    expect(await beats('primitives-glassdots--pool')).toEqual([
      { layer: 'a', running: 1, duration: 8042 },
      { layer: 'b', running: 1, duration: 11435 },
      { layer: 'c', running: 1, duration: 15959 },
    ])
    expect((await beats('primitives-glassdots--corner')).map((b) => b.duration)).toEqual([
      5027, 7150, 9978,
    ])
  })

  test('a layer’s brightness really moves, between dark and full', async ({ story, page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open('primitives-glassdots--corner')
    const seen = await page.evaluate(async () => {
      const layer = document.querySelector('[data-layer="a"]')!
      const values: number[] = []
      for (let i = 0; i < 12; i++) {
        values.push(Number(getComputedStyle(layer).opacity))
        await new Promise((done) => setTimeout(done, 450))
      }
      return values
    })
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.2)
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...seen)).toBeLessThanOrEqual(1)
  })

  test('under reduced motion nothing moves: every layer sits half bright', async ({
    story,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await story.open('primitives-glassdots--corner')
    const state = await page.evaluate(() =>
      [...document.querySelectorAll('[data-layer]')].map((layer) => ({
        running: layer.getAnimations().length,
        opacity: getComputedStyle(layer).opacity,
      })),
    )
    expect(state).toEqual([
      { running: 0, opacity: '0.5' },
      { running: 0, opacity: '0.5' },
      { running: 0, opacity: '0.5' },
    ])
  })

  test('small rectangles carry the dots in light and leave them out in dark', async ({
    story,
    page,
  }) => {
    await story.open('primitives-glassdots--small-rectangles')
    const rect = page.getByText('Overview')
    await expect(rect.locator('[data-glass-dots]')).toBeVisible()
    const tile = await rect
      .locator('[data-layer="a"]')
      .evaluate((e) => getComputedStyle(e).backgroundSize)
    expect(tile).toBe('15px 30px')
    await story.open('primitives-glassdots--small-rectangles', { mode: 'dark' })
    await expect(page.getByText('Overview').locator('[data-glass-dots]')).toBeHidden()
  })

  test('the pool follows the pointer when a hook drives it', async ({ story, page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await story.open('primitives-glassdots--pool-follows-pointer')
    const header = page.locator('header')
    const box = (await header.boundingBox())!
    const root = header.locator('..')
    const at = () => root.evaluate((e) => parseFloat(e.style.getPropertyValue('--glass-x')))
    await page.mouse.move(box.x + 30, box.y + 100)
    await expect.poll(at).toBeLessThan(15)
    await page.mouse.move(box.x + box.width - 30, box.y + 100)
    await expect.poll(at).toBeGreaterThan(85)
  })

  test('renders without errors', async ({ story }) => {
    for (const id of ['corner', 'pool', 'dark', 'small-rectangles', 'pool-follows-pointer']) {
      await story.open(`primitives-glassdots--${id}`)
    }
    expect(story.errors).toEqual([])
  })
})
