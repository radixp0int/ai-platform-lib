import { expect, test } from '../../../tests/story'

test.describe('TopBar', () => {
  test('it is the page banner, and the logo is a link home', async ({ story, page }) => {
    await story.open('components-top-bar--default')
    const bar = page.getByRole('banner')
    await expect(bar.getByRole('link', { name: 'Acme, go to Home' })).toHaveAttribute(
      'href',
      '#home',
    )
  })

  test('the slots sit left, middle and right, with the environment beside the logo', async ({
    story,
    page,
  }) => {
    await story.open('components-top-bar--uat')
    const x = async (name: string | RegExp, role: 'button' | 'link' | 'navigation' = 'button') =>
      (await page.getByRole(role, { name }).boundingBox())!.x
    const toggle = await x('Toggle menu')
    const logo = await x(/go to Home/, 'link')
    const environment = (await page.locator('[data-environment]').boundingBox())!.x
    const tabs = await x('Pinned pages', 'navigation')
    const search = await x('Search pages')
    expect(toggle).toBeLessThan(logo)
    expect(logo).toBeLessThan(environment)
    expect(environment).toBeLessThan(tabs)
    expect(tabs).toBeLessThan(search)
    expect(search).toBeGreaterThan(1280 - 140)
  })

  test('every control in the bar is a 44 pixel target', async ({ story, page }) => {
    await story.open('components-top-bar--uat')
    for (const name of ['Toggle menu', 'Search pages', 'Notifications', /Manage pinned pages/]) {
      const box = (await page.getByRole('button', { name }).boundingBox())!
      expect([box.width, box.height]).toEqual([44, 44])
    }
  })

  test('the bar names every environment but production', async ({ story, page }) => {
    await story.open('components-top-bar--environments')
    const bars = page.getByRole('banner')
    await expect(bars).toHaveCount(5)
    const names = await bars.evaluateAll((nodes) =>
      nodes.map((node) => node.querySelector('[data-environment]')?.textContent?.trim() ?? null),
    )
    expect(names).toEqual([
      'Environment: Local',
      'Environment: RND',
      'Environment: UAT',
      'Environment: QA',
      null,
    ])
    // Small print beside the logo, not a banner: it stays shorter than a control.
    const box = (await page.locator('[data-environment]').first().boundingBox())!
    expect(box.height).toBeLessThan(28)
  })

  test('production looks the way the bar always has', async ({ story, page }) => {
    await story.open('components-top-bar--production')
    await expect(page.locator('[data-environment]')).toHaveCount(0)
  })

  test('the environment is readable in dark mode too', async ({ story, page }) => {
    await story.open('components-top-bar--uat', { mode: 'dark' })
    const badge = page.locator('[data-environment="uat"]')
    await expect(badge).toBeVisible()
    await expect(badge).toHaveCSS('text-transform', 'uppercase')
  })

  test('search opens from its button and from the shortcut, and is absent when not given', async ({
    story,
    page,
  }) => {
    await story.open('components-top-bar--default')
    await expect(page.getByRole('button', { name: 'Search pages' })).toHaveCount(0)
    await story.open('components-top-bar--with-search')
    await page.getByRole('button', { name: 'Search pages' }).click()
    const panel = page.getByRole('dialog', { name: 'Search pages' })
    await expect(panel.getByRole('combobox')).toBeFocused()
    await panel.getByRole('combobox').fill('zzz')
    await expect(panel).toContainText('No pages or actions match “zzz”.')
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
    await page.keyboard.press('Control+k')
    await expect(panel).toBeVisible()
  })

  test('on a phone the logo folds to its mark and the environment stays', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await story.open('components-top-bar--compact')
    const bar = page.getByRole('banner')
    const home = bar.getByRole('link', { name: 'Acme, go to Home' })
    await expect(home).toBeVisible()
    await expect(home.getByText('Acme', { exact: true })).toBeHidden()
    await expect(bar.locator('[data-environment="qa"]')).toBeVisible()
    // Nothing in the bar is pushed past its edge.
    expect(await bar.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  })

  test('on a phone the favorites fold into the pin button, where they are still links', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await story.open('components-top-bar--compact')
    await expect(page.getByRole('navigation', { name: 'Pinned pages' })).toBeHidden()
    await page.getByRole('button', { name: /Manage pinned pages/ }).click()
    const manager = page.getByRole('dialog', { name: 'Pinned pages' })
    await expect(manager.getByRole('link', { name: 'Chat' })).toHaveAttribute('href', '#chat')
    await expect(manager.getByRole('link', { name: /Tasks/ })).toBeVisible()
  })

  test('a focused flow swaps the slots without the bar changing', async ({ story, page }) => {
    await story.open('components-top-bar--focused-flow')
    const bar = page.getByRole('banner')
    await expect(bar.getByRole('button', { name: 'Close and discard this source' })).toBeVisible()
    await expect(bar).toContainText('Add a source')
    // The title is a trail, so it is a landmark and its last step is the current page.
    await expect(bar.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Ingestion')
    await expect(bar.locator('[aria-current="page"]')).toHaveText('Add a source')
    expect((await bar.boundingBox())!.height).toBe(60)
  })

  test('in dark mode the bar drops to the panel colour', async ({ story, page }) => {
    const colour = () =>
      page.getByRole('banner').evaluate((node) => getComputedStyle(node).backgroundColor)
    await story.open('components-top-bar--default')
    const light = await colour()
    await story.open('components-top-bar--default', { mode: 'dark' })
    expect(await colour()).not.toBe(light)
  })

  test('the bar is flat, with a one pixel white line under it, in light and dark', async ({
    story,
    page,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      await story.open('components-top-bar--default', { mode })
      const look = await page.getByRole('banner').evaluate((node) => {
        const style = getComputedStyle(node)
        return [style.backgroundImage, style.borderBottomWidth, style.borderBottomColor]
      })
      // Tailwind writes white/10 as a mix in oklab, which the browser reports as white at 0.1.
      expect(look.slice(0, 2)).toEqual(['none', '1px'])
      expect(look[2]).toMatch(/^(rgba\(255, 255, 255, 0\.1\)|oklab\(0\.99\d* [^/]+ \/ 0\.1\))$/)
    }
  })
})
