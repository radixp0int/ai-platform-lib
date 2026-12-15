import { expect, test } from '../../../tests/story'

test.describe('Platform banner', () => {
  test('only the incident is an alert, and each kind says what it is in words', async ({
    story,
    page,
  }) => {
    await story.open('components-platform-banner--kinds')
    await expect(page.getByRole('alert')).toHaveCount(1)
    await expect(page.getByRole('alert')).toContainText('Runs are delayed')
    await expect(page.getByRole('status')).toHaveCount(4)
    for (const word of ['New', 'Maintenance', 'Incident', 'Resolved']) {
      await expect(page.getByText(word, { exact: true })).toBeVisible()
    }
  })

  test('is one 44px line on a wide page, with a 28px action and a 32px ×', async ({
    story,
    page,
  }) => {
    await story.open('components-platform-banner--playground')
    const banner = page.getByRole('status')
    expect((await banner.boundingBox())!.height).toBe(44)
    expect((await page.getByRole('link').boundingBox())!.height).toBe(28)
    expect((await page.getByRole('button', { name: 'Dismiss' }).boundingBox())!.width).toBe(32)
    await expect(page.getByText('Run traces are live', { exact: false })).toHaveCSS(
      'font-size',
      '13.5px',
    )
    await expect(page.getByText('New', { exact: true })).toHaveCSS('font-size', '10.5px')
  })

  test('a link to a status page opens a new tab and says so', async ({ story, page }) => {
    await story.open('components-platform-banner--kinds')
    const link = page.getByRole('link', { name: 'Status page (opens in a new tab)' })
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('at phone width the strip grows and the glyph and × stay with the first line', async ({
    story,
    page,
  }) => {
    await story.open('components-platform-banner--phone')
    const banner = page.getByRole('status').first()
    expect((await banner.boundingBox())!.width).toBe(390)
    expect((await banner.boundingBox())!.height).toBeGreaterThan(44)
    const glyph = banner.locator('span[aria-hidden="true"]:not([data-glass-dots])').first()
    await expect(glyph).toHaveCSS('align-self', 'flex-start')
    await expect(banner.getByRole('button', { name: 'Dismiss' })).toHaveCSS(
      'align-self',
      'flex-start',
    )
    // Nothing runs off the side of any strip.
    for (const strip of await page.locator('[data-tone]').all()) {
      expect(await strip.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
    }
  })

  test('takes the tone in dark mode as an edge along the bottom, not a slab of colour', async ({
    story,
    page,
  }) => {
    await story.open('components-platform-banner--kinds', { mode: 'dark' })
    const banner = page.getByRole('alert')
    await expect(banner).toHaveCSS('box-shadow', /inset/)
    // A tint of the panel: a dark colour, not the red the light mode fills with.
    const lightness = await banner.evaluate((el) =>
      Number.parseFloat(/\((\S+)/.exec(getComputedStyle(el).backgroundColor)![1]),
    )
    expect(lightness).toBeLessThan(0.35)
  })

  test('dismissing it hands the choice to the host, which can bring it back', async ({
    story,
    page,
  }) => {
    await story.open('components-platform-banner--dismissible')
    await page.getByRole('button', { name: 'Dismiss the all-clear' }).click()
    await expect(page.getByText('Runs are back to normal')).toBeHidden()
    await page.getByRole('button', { name: 'Show the banner again' }).click()
    await expect(page.getByText('Runs are back to normal')).toBeVisible()
  })

  test('sits above the top bar and does not cover it', async ({ story, page }) => {
    await story.open('components-platform-banner--above-top-bar')
    const banner = (await page.getByRole('status').boundingBox())!
    const bar = (await page.getByRole('banner').boundingBox())!
    expect(banner.y + banner.height).toBeLessThanOrEqual(bar.y)
  })
})
