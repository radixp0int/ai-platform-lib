import { expect, test } from '../../../../tests/story'

test.describe('ReferencePanel', () => {
  test('the references are tabs, and choosing one shows that source', async ({ story, page }) => {
    const root = await story.open('chat-components-referencepanel--back-button')
    const tabs = page.getByRole('tablist', { name: 'References' })
    await expect(tabs.getByRole('tab', { name: '1' })).toHaveAttribute('aria-selected', 'true')
    await expect(root).toContainText('Support response policy (2026)')
    await tabs.getByRole('tab', { name: '2' }).click()
    await expect(tabs.getByRole('tab', { name: '2' })).toHaveAttribute('aria-selected', 'true')
    await expect(root).not.toContainText('Support response policy (2026)')
  })

  test('Next and Previous step through, and stop at the ends', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--back-button')
    const previous = page.getByRole('button', { name: 'Previous reference' })
    const next = page.getByRole('button', { name: 'Next reference' })
    await expect(previous).toBeDisabled()
    await next.click()
    await expect(previous).toBeEnabled()
    await next.click()
    await expect(next).toBeDisabled()
  })

  test('the cited passages are marked in the source', async ({ story }) => {
    const root = await story.open('chat-components-referencepanel--back-button')
    await expect(root.locator('mark').first()).toHaveText('within 4 hours at all times')
  })

  test('a source with a file links to the original', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--back-button')
    await expect(
      page.getByRole('link', { name: 'Open original document: Support response policy (2026)' }),
    ).toHaveAttribute('href', /support-2026\.pdf$/)
  })

  test('many references still fit: the tab list scrolls', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--many-references')
    const tabs = page.getByRole('tablist', { name: 'References' })
    expect(await tabs.getByRole('tab').count()).toBeGreaterThan(10)
    await expect(page.getByRole('button', { name: 'Close references' })).toBeVisible()
  })

  test('sources read but not cited are dashed, and the filter narrows the list', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-referencepanel--read-but-not-cited')
    const tabs = page.getByRole('tablist', { name: 'References' })
    await expect(tabs.getByRole('tab')).toHaveCount(6)
    await expect(tabs.getByRole('tab', { name: /not used/ }).first()).toHaveCSS(
      'border-top-style',
      'dashed',
    )
    await page.getByRole('button', { name: 'Filter references' }).click()
    await page.getByRole('menuitemradio', { name: /^Not used/ }).click()
    await expect(tabs.getByRole('tab')).toHaveCount(3)
    await expect(tabs.getByRole('tab', { name: /^4/ })).toHaveAttribute('aria-selected', 'true')
  })

  test('a number jumped to among 200 stops clear of the fade, and fits its badge', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-referencepanel--two-hundred-references')
    const rail = page.getByRole('tablist', { name: 'References' })
    const jump = page.getByRole('textbox', { name: 'Jump to reference number' })
    await jump.fill('188')
    await jump.press('Enter')
    const chosen = rail.getByRole('tab', { selected: true })
    await expect(chosen).toContainText('188')
    // Long scrolls are smooth, so wait for it to settle 32px short of the edge.
    await expect
      .poll(async () => {
        const [row, pill] = [await rail.boundingBox(), await chosen.boundingBox()]
        return Math.round(row!.x + row!.width - (pill!.x + pill!.width))
      })
      .toBeGreaterThanOrEqual(31)
    const badge = page.locator('[aria-label^="Reference 188"] span[aria-hidden]').first()
    expect(await badge.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  })

  test('without popOut there is no pop-out button', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--with-original')
    await expect(page.getByRole('tab', { name: 'Original' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open original in a pop-up' })).toHaveCount(0)
  })

  test('the pop-out button opens the original in a dialog named for the source', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-referencepanel--with-pop-out')
    // Offered from the excerpt too: the reader needn't switch views first.
    await expect(page.getByRole('tab', { name: 'Excerpt' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await page.getByRole('button', { name: 'Open original in a pop-up' }).click()
    const dialog = page.getByRole('dialog', { name: 'Support response policy (2026)' })
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('canvas').first()).toBeVisible({ timeout: 20_000 })
    await expect(dialog.getByText('Page 1 of 3')).toBeVisible()
  })

  test('the dialog expands, and its zoom leaves the panel’s alone', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--with-pop-out')
    await page.getByRole('tab', { name: 'Original' }).click()
    await page.getByRole('button', { name: 'Open original in a pop-up' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('canvas').first()).toBeVisible({ timeout: 20_000 })

    const width = async () => (await dialog.getByRole('group').boundingBox())!.width
    const before = await width()
    await dialog.getByRole('button', { name: 'Expand original' }).click()
    await expect.poll(width).toBeGreaterThan(before)

    await dialog.getByRole('button', { name: 'Zoom in' }).click()
    await expect(dialog.getByText('125%')).toBeVisible()
    await dialog.getByRole('button', { name: 'Close original' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByText('100%')).toBeVisible()
  })

  test('Escape closes the dialog and leaves the panel on its reference', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-referencepanel--with-pop-out')
    const opener = page.getByRole('button', { name: 'Open original in a pop-up' })
    await opener.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // An arrow key in the dialog must not turn the panel to the next reference.
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(
      page.getByRole('tablist', { name: 'References' }).getByRole('tab', { name: '1' }),
    ).toHaveAttribute('aria-selected', 'true')
    await expect(opener).toBeFocused()
  })

  test('a source with no original has no pop-out button either', async ({ story, page }) => {
    await story.open('chat-components-referencepanel--with-pop-out')
    await page.getByRole('tablist', { name: 'References' }).getByRole('tab', { name: '2' }).click()
    await expect(page.getByRole('button', { name: 'Open original in a pop-up' })).toHaveCount(0)
  })
})
