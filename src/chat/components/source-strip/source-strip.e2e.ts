import { expect, test } from '../../../../tests/story'

test.describe('SourceStrip', () => {
  test('each source is a numbered button', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--default')
    await expect(
      page.getByRole('button', { name: '1 Support response policy (2026)' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: '3 Refund approval runbook' })).toBeVisible()
  })

  test('a source with a file also links to the original', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--default')
    await expect(
      page.getByRole('link', { name: 'Open original document: Support response policy (2026)' }),
    ).toHaveAttribute('href', /support-2026\.pdf$/)
  })

  test('past eight it folds the rest behind a count, and shows them on request', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-sourcestrip--many')
    await expect(page.getByRole('button', { name: /^\d+ Working paper/ })).toHaveCount(8)
    await page.getByRole('button', { name: '+6 more' }).click()
    await expect(page.getByRole('button', { name: /^\d+ Working paper/ })).toHaveCount(14)
  })

  test('a long title is cut inside its pill', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--long-titles')
    const pill = page.getByRole('button', { name: /^1 Response policy/ })
    expect((await pill.boundingBox())!.height).toBeLessThan(40)
  })

  test('a label above the pills names the group, and has no icon of its own', async ({
    story,
    page,
  }) => {
    await story.open('chat-components-sourcestrip--labelled')
    const group = page.getByRole('group', { name: 'Citations:' })
    await expect(group).toBeVisible()
    const label = page.getByText('Citations:', { exact: true }).locator('..')
    await expect(label.locator('svg')).toHaveCount(0)
    // Above the pills, not beside them.
    const labelBox = (await label.boundingBox())!
    const pillBox = (await page.getByRole('button', { name: /^1 Support/ }).boundingBox())!
    expect(labelBox.y + labelBox.height).toBeLessThanOrEqual(pillBox.y)
  })

  test('the label text and icon are props', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--custom-label')
    await expect(page.getByRole('group', { name: 'Sources:' })).toBeVisible()
    await expect(page.getByText('Citations:', { exact: true })).toHaveCount(0)
  })

  test('icon: true adds the document icon before the text', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--label-with-icon')
    const label = page.getByText('Citations:', { exact: true }).locator('..')
    await expect(label).toBeVisible()
    await expect(label.locator('svg')).toHaveCount(1)
  })

  test('with no label there is no label row, and the pills stay', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--default')
    await expect(page.getByRole('group')).toHaveCount(0)
    await expect(page.getByText('Citations:')).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: '1 Support response policy (2026)' }),
    ).toBeVisible()
  })

  test('the label can be set in bold', async ({ story, page }) => {
    const weight = () =>
      page
        .getByText('Citations:', { exact: true })
        .evaluate((el) => getComputedStyle(el.parentElement!).fontWeight)
    await story.open('chat-components-sourcestrip--labelled')
    expect(await weight()).toBe('600')
    await story.open('chat-components-sourcestrip--bold-label')
    expect(await weight()).toBe('700')
  })

  test('the label comes in three sizes, and the icon grows with it', async ({ story, page }) => {
    await story.open('chat-components-sourcestrip--label-sizes')
    const measure = async (size: string) => {
      const row = page.getByText(`Citations (${size}):`, { exact: true }).locator('..')
      return {
        font: await row.evaluate((el) => getComputedStyle(el).fontSize),
        icon: await row.locator('svg').getAttribute('width'),
      }
    }
    expect(await measure('sm')).toEqual({ font: '11px', icon: '13' })
    expect(await measure('md')).toEqual({ font: '12px', icon: '14' })
    expect(await measure('lg')).toEqual({ font: '14px', icon: '16' })
  })
})
