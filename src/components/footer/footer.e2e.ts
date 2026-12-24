import type { Locator } from '@playwright/test'
import { expect, test } from '../../../tests/story'

// Where the content ends in a 1280px window: the 1180px column, less its 32px padding.
const END = 1198
// And where it starts: the same column's left edge.
const START = 82

const box = async (locator: Locator) => (await locator.boundingBox())!

test.describe('Footer small print and links', () => {
  test('is the page’s content-info landmark, and says all rights reserved', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    await expect(page.getByRole('contentinfo')).toContainText(
      '© 2026 Acme, Inc. All rights reserved.',
    )
  })

  test('shows the UI and API builds', async ({ story, page }) => {
    await story.open('components-footer--compact')
    await expect(page.getByRole('term')).toHaveText(['UI', 'API'])
    await expect(page.getByRole('definition')).toHaveText(['1.9.4', '2.14.0'])
  })

  test('a build that is not known shows a dash and is read as unavailable', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--api-unavailable')
    const api = page.getByRole('definition').nth(1)
    await expect(api).toContainText('—')
    await expect(api.locator('.sr-only')).toHaveText('unavailable')
  })

  test('has four links, and every one is at least a 24 pixel target', async ({ story, page }) => {
    await story.open('components-footer--compact')
    const nav = page.getByRole('navigation', { name: 'Help and legal' })
    const items = nav.locator('a, button')
    await expect(items).toHaveCount(4)
    for (const item of await items.all()) {
      expect((await box(item)).height).toBeGreaterThanOrEqual(24)
    }
  })

  test('an external link opens a new tab and says so; an internal one does not', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    const docs = page.getByRole('link', { name: 'Documentation (opens in a new tab)' })
    await expect(docs).toHaveAttribute('target', '_blank')
    await expect(docs).toHaveAttribute('rel', 'noopener noreferrer')
    await expect(page.getByRole('link', { name: 'Privacy' })).not.toHaveAttribute('target')
  })

  test('the mark and then the links take the focus ring in order when tabbed to', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    await page.keyboard.press('Tab')
    const home = page.getByRole('link', { name: 'Acme, go to Home' })
    await expect(home).toBeFocused()
    await expect(home).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Tab')
    const first = page.getByRole('button', { name: 'Support' })
    await expect(first).toBeFocused()
    await expect(first).toHaveCSS('outline-style', 'solid')
  })
})

test.describe('Footer support dialog', () => {
  test('Support is a button that opens its FAQs in a dialog, outside the footer', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    const support = page.getByRole('button', { name: 'Support' })
    await expect(support).toHaveAttribute('aria-haspopup', 'dialog')
    await support.click()
    const dialog = page.getByRole('dialog', { name: 'Support' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('The questions people ask most.')
    await expect(dialog.getByRole('button', { name: 'I was signed out' })).toBeVisible()
    await expect(page.getByRole('contentinfo').locator('dialog')).toHaveCount(0)
  })

  test('an FAQ opens inside it, and the text is not the footer’s white', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    await page.getByRole('button', { name: 'Support' }).click()
    const dialog = page.getByRole('dialog', { name: 'Support' })
    await dialog.getByRole('button', { name: 'What should I send to support?' }).click()
    const answer = dialog.getByText('include the UI and API builds')
    await expect(answer).toBeVisible()
    const colour = await answer.evaluate((el) => getComputedStyle(el).color)
    expect(colour).not.toBe('rgb(255, 255, 255)')
  })

  test('Escape closes it and focus goes back to the link', async ({ story, page }) => {
    await story.open('components-footer--compact')
    const support = page.getByRole('button', { name: 'Support' })
    await support.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(support).toBeFocused()
  })

  test('the Support Open story opens by itself', async ({ story, page }) => {
    await story.open('components-footer--support-open')
    await expect(page.getByRole('dialog', { name: 'Support' })).toBeVisible()
  })
})

test.describe('Footer density', () => {
  test('is compact on a 1280px laptop and on a 1366px one, and comfortable from 1367px', async ({
    story,
    page,
  }) => {
    for (const [width, density] of [
      [1280, 'compact'],
      [1366, 'compact'],
      [1367, 'comfortable'],
      [1440, 'comfortable'],
    ] as const) {
      await page.setViewportSize({ width, height: 800 })
      await story.open('components-footer--default')
      await expect(page.getByRole('contentinfo'), `${width}px wide`).toHaveAttribute(
        'data-density',
        density,
      )
    }
  })

  test('follows the window when it is resized', async ({ story, page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await story.open('components-footer--default')
    await expect(page.getByRole('contentinfo')).toHaveAttribute('data-density', 'comfortable')
    await page.setViewportSize({ width: 1024, height: 768 })
    await expect(page.getByRole('contentinfo')).toHaveAttribute('data-density', 'compact')
  })

  test('compact is one short row that gives the name to the top bar', async ({ story, page }) => {
    await story.open('components-footer--compact')
    const footer = page.getByRole('contentinfo')
    expect((await box(footer)).height).toBeLessThan(52)
    await expect(footer.getByText('Acme', { exact: true })).toHaveCount(0)
    await expect(page.locator('[data-footer-build]')).toHaveCount(0)
  })

  test('compact keeps the mark, as a link home, at the start of the row', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    const home = page.getByRole('link', { name: 'Acme, go to Home' })
    await expect(home).toHaveAttribute('href', '#home')
    await expect(home.locator('.ui-orb')).toBeVisible()
    const mark = await box(home.locator('.ui-orb'))
    expect(mark.width).toBe(20)
    expect((await box(home)).height).toBeGreaterThanOrEqual(24)
    const print = await box(page.getByText('© 2026 Acme, Inc.'))
    expect(mark.x + mark.width).toBeLessThan(print.x)
    // Centred on the line with the small print, and the row is no taller for it.
    expect(Math.abs(mark.y + mark.height / 2 - (print.y + print.height / 2))).toBeLessThan(3)
    expect((await box(page.getByRole('contentinfo'))).height).toBeLessThan(52)
  })

  test('full is two rows with the name, and a hairline between them', async ({ story, page }) => {
    await story.open('components-footer--full')
    const footer = page.getByRole('contentinfo')
    expect((await box(footer)).height).toBeGreaterThan(100)
    await expect(page.getByRole('link', { name: 'Acme, go to Home' })).toHaveAttribute(
      'href',
      '#home',
    )
    await expect(page.locator('[data-footer-build]')).toHaveCSS('border-top-width', '1px')
  })

  test('compact puts the small print left, then the builds, and the links at the end', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    const print = await box(page.getByText('© 2026 Acme, Inc.'))
    const builds = await box(page.locator('dl'))
    const nav = await box(page.getByRole('navigation'))
    expect(print.x).toBeLessThan(builds.x)
    expect(builds.x + builds.width).toBeLessThan(nav.x)
    expect(Math.abs(nav.x + nav.width - END)).toBeLessThanOrEqual(8)
    // One row: they share a line.
    expect(Math.abs(print.y - nav.y)).toBeLessThan(12)
  })

  test('at tablet width the groups wrap, nothing scrolls sideways, and every link is a target', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await story.open('components-footer--for-admins')
    const footer = page.getByRole('contentinfo')
    await expect(footer).toHaveAttribute('data-density', 'compact')
    const { height } = await box(footer)
    expect(height).toBeGreaterThan(52)
    expect(height).toBeLessThan(96)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
    for (const item of await page.getByRole('navigation').locator('a, button').all()) {
      expect((await box(item)).height).toBeGreaterThanOrEqual(24)
    }
  })

  test('on a phone nothing scrolls sideways', async ({ story, page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await story.open('components-footer--for-admins')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
})

test.describe('Footer links for admins', () => {
  test('a member sees four links and no Status', async ({ story, page }) => {
    await story.open('components-footer--compact')
    const nav = page.getByRole('navigation', { name: 'Help and legal' })
    await expect(nav.locator('a, button')).toHaveCount(4)
    await expect(nav.getByRole('link', { name: 'Status' })).toHaveCount(0)
  })

  test('an admin gets a Status link as a fifth, and the row still fits on one line', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--for-admins')
    const nav = page.getByRole('navigation', { name: 'Help and legal' })
    await expect(nav.locator('a, button')).toHaveCount(5)
    await expect(nav.getByRole('link', { name: 'Status' })).toHaveAttribute('href', '#status')
    expect((await box(page.getByRole('contentinfo'))).height).toBeLessThan(52)
  })
})

test.describe('Footer surface', () => {
  test('the brand footer is the top bar’s navy, and flat it is the same colour', async ({
    story,
    page,
  }) => {
    await story.open('components-top-bar--default')
    const navy = await page
      .getByRole('banner')
      .evaluate((el) => getComputedStyle(el).backgroundColor)
    await story.open('components-footer--flat')
    await expect(page.getByRole('contentinfo')).toHaveCSS('background-color', navy)
    await expect(page.locator('[data-glass-dots]')).toHaveCount(0)
  })

  test('the glass is in the brand footer and not in the quiet one', async ({ story, page }) => {
    await story.open('components-footer--compact')
    await expect(page.locator('[data-glass-dots="corner"]')).toHaveCount(1)
    await story.open('components-footer--quiet')
    await expect(page.locator('[data-glass-dots]')).toHaveCount(0)
    await expect(page.getByRole('contentinfo')).toHaveCSS('border-top-width', '1px')
  })

  test('in dark mode the brand footer drops to the panel colour with a hairline', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--flat', { mode: 'dark' })
    const footer = page.getByRole('contentinfo')
    await expect(footer).toHaveCSS('border-top-width', '1px')
    const colour = await footer.evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(colour).not.toBe('rgb(0, 42, 82)')
  })

  test('a footer with no links draws no navigation, and no builds draws no row', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--minimal')
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.locator('[data-footer-build]')).toHaveCount(0)
  })

  test('closes the page: at the bottom of the window when the page is short', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--in-a-page')
    const footer = await box(page.getByRole('contentinfo'))
    expect(Math.round(footer.y + footer.height)).toBe(800)
    expect((await box(page.getByRole('banner').first())).y).toBe(0)
  })
})

test.describe('Footer look props', () => {
  test('a host’s mark replaces the orb and is fitted to its box', async ({ story, page }) => {
    await story.open('components-footer--custom-mark')
    const logo = page.getByRole('img', { name: 'Acme logo' })
    await expect(logo).toBeVisible()
    await expect(page.locator('.ui-orb')).toHaveCount(0)
    const size = await box(logo)
    expect([size.width, size.height]).toEqual([24, 24])
    await expect(page.getByRole('link', { name: 'Acme, go to Home' })).toBeVisible()
  })

  test('`mark={null}` leaves no mark, and the small print starts at the column’s edge', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--no-mark')
    await expect(page.locator('.ui-orb')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Acme, go to Home' })).toHaveCount(0)
    const print = await box(page.getByText('© 2026 Acme, Inc.'))
    expect(Math.abs(print.x - START)).toBeLessThanOrEqual(2)
  })

  test('centred and full, every line is centred in the window', async ({ story, page }) => {
    await story.open('components-footer--centred')
    const middle = (...boxes: { x: number; width: number }[]) => {
      const left = Math.min(...boxes.map((b) => b.x))
      const right = Math.max(...boxes.map((b) => b.x + b.width))
      return (left + right) / 2
    }
    // The name and the small print are one line, so it is the pair that is centred.
    const line = middle(
      await box(page.getByRole('link', { name: 'Acme, go to Home' })),
      await box(page.getByText('© 2026 Acme, Inc.')),
    )
    const links = middle(await box(page.getByRole('navigation')))
    const builds = middle(await box(page.locator('dl')))
    for (const centre of [line, links, builds]) {
      expect(Math.abs(centre - 640)).toBeLessThanOrEqual(12)
    }
    // The lines are stacked: the name's line, then the links, then the builds.
    const name = await box(page.getByRole('link', { name: 'Acme, go to Home' }))
    const nav = await box(page.getByRole('navigation'))
    const dl = await box(page.locator('dl'))
    expect(nav.y).toBeGreaterThan(name.y + name.height)
    expect(dl.y).toBeGreaterThan(nav.y + nav.height)
    // The hairline still spans the column.
    const row = await box(page.locator('[data-footer-build]'))
    expect(Math.abs(row.width - (END - START))).toBeLessThanOrEqual(2)
  })

  test('centred and compact, it is one line with the same room on both sides', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--centred-compact')
    const footer = page.getByRole('contentinfo')
    expect((await box(footer)).height).toBeLessThan(52)
    const home = await box(page.getByRole('link', { name: 'Acme, go to Home' }))
    const nav = await box(page.getByRole('navigation'))
    const left = home.x - START
    const right = END - (nav.x + nav.width)
    expect(left).toBeGreaterThan(20)
    expect(Math.abs(left - right)).toBeLessThanOrEqual(14)
  })

  test('`linkUnderline="always"` underlines every link, and the default does not', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--compact')
    await expect(page.getByRole('link', { name: 'Privacy' })).toHaveCSS(
      'text-decoration-line',
      'none',
    )
    await story.open('components-footer--underlined-links')
    for (const name of ['Privacy', 'Terms']) {
      await expect(page.getByRole('link', { name })).toHaveCSS('text-decoration-line', 'underline')
    }
    await expect(page.getByRole('button', { name: 'Support' })).toHaveCSS(
      'text-decoration-line',
      'underline',
    )
  })

  test('`showDivider={false}` takes the hairline off a full footer’s builds', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--no-divider')
    await expect(page.locator('[data-footer-build]')).toHaveCSS('border-top-width', '0px')
    await story.open('components-footer--full')
    await expect(page.locator('[data-footer-build]')).toHaveCSS('border-top-width', '1px')
  })

  test('`columnClassName` sets the column: here the whole width, less the padding', async ({
    story,
    page,
  }) => {
    await story.open('components-footer--full-width')
    const mark = await box(page.locator('.ui-orb'))
    const nav = await box(page.getByRole('navigation'))
    expect(Math.abs(mark.x - 24)).toBeLessThanOrEqual(2)
    expect(Math.abs(1280 - 24 - (nav.x + nav.width))).toBeLessThanOrEqual(2)
  })
})

test.describe('Footer and the Wide content width', () => {
  test('its column is the page’s: 1180px, then the whole window less 24px in Wide', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 1600, height: 800 })
    await story.open('components-footer--full')
    const nav = page.getByRole('navigation')
    // Centred: (1600 − 1180) ÷ 2 = 210, and the column's 32px of padding.
    expect(Math.abs((await box(page.locator('.ui-orb'))).x - 242)).toBeLessThanOrEqual(2)

    await page.evaluate(() => document.documentElement.setAttribute('data-content-width', 'wide'))
    await expect.poll(async () => (await box(page.locator('.ui-orb'))).x).toBeLessThanOrEqual(26)
    const right = await box(nav)
    expect(Math.abs(1600 - 24 - (right.x + right.width))).toBeLessThanOrEqual(2)
  })
})
