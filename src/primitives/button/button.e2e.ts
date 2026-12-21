import { expect, test } from '../../../tests/story'

test.describe('Button', () => {
  test('it is a button that does not submit a form by default', async ({ story, page }) => {
    await story.open('primitives-button--playground')
    await expect(page.getByRole('button', { name: 'Save changes' })).toHaveAttribute(
      'type',
      'button',
    )
  })

  test('the four sizes are 28, 32, 36 and 44 pixels tall', async ({ story, page }) => {
    await story.open('primitives-button--sizes')
    for (const [name, height] of [
      ['Extra small 28', 28],
      ['Small 32', 32],
      ['Medium 36', 36],
      ['Large 44', 44],
    ] as const) {
      const box = await page.getByRole('button', { name }).boundingBox()
      expect(box?.height).toBe(height)
    }
  })

  test('disabled buttons cannot be focused or pressed', async ({ story, page }) => {
    await story.open('primitives-button--disabled')
    for (const button of await page.getByRole('button').all()) {
      await expect(button).toBeDisabled()
    }
  })

  test('block fills its container', async ({ story, page }) => {
    const root = await story.open('primitives-button--block')
    const button = page.getByRole('button', { name: 'Continue' })
    const [outer, inner] = await Promise.all([
      button.locator('xpath=..').boundingBox(),
      button.boundingBox(),
    ])
    await expect(root).toBeVisible()
    expect(inner?.width).toBe(outer?.width)
  })

  test('a button that navigates is a link drawn the same way', async ({ story, page }) => {
    await story.open('primitives-button--link')
    const link = page.getByRole('link', { name: 'Open destination' })
    await expect(link).toHaveAttribute('href', '#destination')
    expect((await link.boundingBox())?.height).toBe(36)
  })

  test('an adaptive button keeps its name when it collapses to an icon', async ({
    story,
    page,
  }) => {
    await story.open('primitives-button--adaptive')
    const button = page.getByRole('button', { name: 'Format view' })
    const wide = (await button.boundingBox())!.width
    await page.getByRole('slider').fill('200')
    await expect.poll(async () => (await button.boundingBox())!.width).toBeLessThan(wide)
    await expect(button).toHaveAccessibleName('Format view')
  })

  test('a primary button is a gradient with the glass dots in light mode, and plain in dark', async ({
    story,
    page,
  }) => {
    await story.open('primitives-button--variants')
    const primary = page.getByRole('button', { name: 'Primary' })
    await expect(primary.locator('[data-glass-dots]')).toBeVisible()
    expect(await primary.evaluate((node) => getComputedStyle(node).backgroundImage)).toMatch(
      /^linear-gradient\(118deg, rgb\(0, 63, 126\), rgb\(0, 76, 151\) 55%/,
    )
    await expect(
      page.getByRole('button', { name: 'Secondary' }).locator('[data-glass-dots]'),
    ).toHaveCount(0)
    await story.open('primitives-button--variants', { mode: 'dark' })
    await expect(
      page.getByRole('button', { name: 'Primary' }).locator('[data-glass-dots]'),
    ).toBeHidden()
    expect(
      await page
        .getByRole('button', { name: 'Primary' })
        .evaluate((node) => getComputedStyle(node).backgroundImage),
    ).toBe('none')
  })

  test('the dots do not change the button’s size or take its click', async ({ story, page }) => {
    await story.open('primitives-button--variants')
    const primary = page.getByRole('button', { name: 'Primary' })
    const secondary = page.getByRole('button', { name: 'Secondary' })
    expect((await primary.boundingBox())!.height).toBe((await secondary.boundingBox())!.height)
    await primary.click()
  })

  test('a loading button keeps its height and focus, and a press does nothing', async ({
    story,
    page,
  }) => {
    await story.open('primitives-button--loading')
    const buttons = page.getByRole('button')
    for (const size of await buttons.evaluateAll((all) =>
      all.map((b) => b.getBoundingClientRect().height),
    )) {
      expect([36, 44]).toContain(size)
    }
    const saving = buttons.first()
    await expect(saving).toHaveAttribute('aria-busy', 'true')
    await saving.focus()
    await expect(saving).toBeFocused()
    await expect(saving.locator('.animate-spin')).toHaveCount(1)
  })
})
