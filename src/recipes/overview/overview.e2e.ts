import { lookAtPng } from '../../../tests/png'
import { expect, test } from '../../../tests/story'
import { DEFAULT_TENANT_ID } from '../../fixtures/platform/tenants'
import { APP_NAME, DEMO_USER_FIRST_NAME } from '../../fixtures/platform/user'

test.describe('Recipes/Overview', () => {
  test('a section tab narrows the page to that section, and Overview comes back', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await expect(tabs.getByRole('tab', { name: /^Workflows/ })).toHaveText(/^Flows\d*$/)
    await expect(tabs.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await tabs.getByRole('tab', { name: /^Ingestion/ }).click()
    await expect(tabs.getByRole('tab', { name: /^Ingestion/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByText('Showing Ingestion only.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Open Ingestion ›' })).toBeVisible()
    await expect(page.getByRole('table', { name: 'Recent document uploads' })).toBeVisible()
    await expect(
      page.getByRole('table', { name: 'Recent document uploads' }).locator('tbody tr'),
    ).toHaveCount(5)
    const data = page.getByRole('table', { name: 'Ingestion data', exact: true })
    await page.getByRole('searchbox', { name: 'Search ingestion data' }).fill('Pricing sheets')
    await expect(data.getByRole('row', { name: /Pricing sheets API/ })).toContainText('Failing')
    await expect(page.getByRole('link', { name: 'Upload documents' })).toBeVisible()

    await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
    await expect(tabs.getByRole('tab', { name: 'Overview' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByRole('heading', { name: 'Answer quality' })).toBeVisible()
  })

  test('Ingestion filters its data preview and opens the upload flow', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: /^Ingestion/ })
      .click()
    const data = page.getByRole('table', { name: 'Ingestion data', exact: true })
    const search = page.getByRole('searchbox', { name: 'Search ingestion data' })
    await expect(data.locator('tbody tr')).toHaveCount(6)
    await search.fill('no matching source')
    await expect(data.getByText('No ingestion data matches')).toBeVisible()
    await search.fill('Dana')
    await expect(data.locator('tbody tr')).toHaveCount(1)
    await expect(data.getByRole('row', { name: /Pricing sheets API/ })).toContainText('Failing')
    await expect(page.getByRole('link', { name: 'View all ingestion data ›' })).toHaveAttribute(
      'href',
      `/t/${DEFAULT_TENANT_ID}/ingestion`,
    )
    await page.getByRole('link', { name: 'Upload documents', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Close and discard this source' })).toBeVisible()
  })

  test('each tab says how many things wait in it', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await expect(tabs.getByRole('tab', { name: 'Ingestion, 1 waiting' })).toBeVisible()
    await expect(tabs.getByRole('tab', { name: 'Admin, 1 waiting' })).toBeVisible()
    await expect(tabs.getByRole('tab', { name: 'Insights', exact: true })).toBeVisible()
  })

  test('Chat leads with recent conversations and resumes the selected chat', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: 'Chat', exact: true })
      .click()
    const recent = page.getByRole('region', { name: 'Your recent conversations' })
    await expect(recent).toBeVisible()
    await expect(recent.getByRole('listitem')).toHaveCount(6)
    await expect(recent.getByRole('listitem').first()).toContainText(
      'Failed syncs this week and who owns them',
    )
    await expect(recent.getByRole('listitem').nth(1)).toContainText('Expense policy: travel limits')
    await expect(recent.getByRole('link', { name: 'New chat', exact: true })).toHaveAttribute(
      'href',
      `/t/${DEFAULT_TENANT_ID}/chat`,
    )
    await expect(recent.getByRole('link', { name: 'View all conversations ›' })).toHaveAttribute(
      'href',
      `/t/${DEFAULT_TENANT_ID}/chat/history`,
    )
    await expect(page.getByText('Conversations today', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Pick up where you left off' })).toHaveCount(0)
    await recent.getByRole('listitem').first().getByRole('link').click()
    await expect(
      page.getByRole('heading', { level: 2, name: 'Failed syncs this week and who owns them' }),
    ).toBeVisible()
  })

  test('number keys open a section, but not while typing in the search', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await page.getByRole('heading', { name: `Where to, ${DEMO_USER_FIRST_NAME}?` }).click()
    await page.keyboard.press('4')
    await expect(tabs.getByRole('tab', { name: /^Workflows/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await page.getByRole('combobox', { name: `Ask ${APP_NAME}, or jump to a section` }).fill('7')
    await expect(tabs.getByRole('tab', { name: /^Workflows/ })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  test('the search asks the assistant or jumps to an action', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const box = page.getByRole('combobox', { name: `Ask ${APP_NAME}, or jump to a section` })
    await box.fill('upload')
    await expect(page.getByRole('option', { name: `Ask ${APP_NAME}: “upload”` })).toBeVisible()
    await page.getByRole('option', { name: /Upload documents/ }).click()
    await expect(page.getByRole('button', { name: 'Close and discard this source' })).toBeVisible()
  })

  for (const mode of ['light', 'dark'] as const) {
    for (const width of [1280, 834]) {
      test(`the search menu spans the field and stays above the section tabs (${mode}, ${width}px)`, async ({
        story,
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await story.open(
          width === 834 ? 'recipes-overview--portrait' : 'recipes-overview--default',
          {
            mode,
          },
        )
        const box = page.getByRole('combobox', { name: `Ask ${APP_NAME}, or jump to a section` })
        await box.fill('upload')
        const menu = page.getByRole('listbox', { name: `Ask ${APP_NAME}, or jump to a section` })
        await expect(menu).toBeVisible()
        const field = (await page.locator('[data-tone="inverse"]').boundingBox())!
        const dropdown = (await menu.boundingBox())!
        expect(dropdown.x).toBeCloseTo(field.x, 0)
        expect(dropdown.width).toBeCloseTo(field.width, 0)

        const tabs = page.getByRole('tablist', { name: 'Sections' })
        const rail = (await tabs.boundingBox())!
        const left = Math.max(dropdown.x, rail.x)
        const right = Math.min(dropdown.x + dropdown.width, rail.x + rail.width)
        const top = Math.max(dropdown.y, rail.y)
        const bottom = Math.min(dropdown.y + dropdown.height, rail.y + rail.height)
        expect(right).toBeGreaterThan(left)
        expect(bottom).toBeGreaterThan(top)
        expect(
          await menu.evaluate(
            (element, point) => element.contains(document.elementFromPoint(point.x, point.y)),
            { x: (left + right) / 2, y: (top + bottom) / 2 },
          ),
        ).toBe(true)

        await box.press('Escape')
        await expect(menu).toHaveCount(0)
        await tabs.getByRole('tab', { name: /^Chat/ }).click()
        await expect(tabs.getByRole('tab', { name: /^Chat/ })).toHaveAttribute(
          'aria-selected',
          'true',
        )
      })
    }
  }

  test('Hide numbers masks the figures and says it is on', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const sections = page.getByRole('region', { name: 'Sections' })
    await expect(sections.getByText('1,171')).toBeVisible()
    const toggle = page.getByRole('button', { name: 'Hide numbers' })
    await toggle.click()
    await expect(page.getByRole('button', { name: 'Show numbers' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(sections.getByText('1,171')).toHaveCount(0)
    await expect(sections.getByText('•••').first()).toBeVisible()
  })

  test('the recent list filters by kind', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const recent = page.getByRole('region', { name: 'Pick up where you left off' })
    await recent.getByRole('button', { name: 'Conversations' }).click()
    await expect(recent.getByRole('link')).toHaveCount(2)
    await expect(recent.getByText('Holiday schedule for the Lisbon office')).toBeVisible()
    await recent.getByRole('button', { name: 'Drafts' }).click()
    await expect(recent.getByText('Holiday schedule for the Lisbon office')).toHaveCount(0)
  })

  test('a Chat-only tenant gets only the sections it has', async ({ story, page }) => {
    await story.open('recipes-overview--chat-only-tenant')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await expect(tabs.getByRole('tab')).toHaveCount(4)
    await expect(page.getByText('3 sections, grouped by what they are for.')).toBeVisible()
    await expect(page.getByText(/doesn’t have Insights/)).toBeVisible()
  })

  test('the Dark and Portrait stories render', async ({ story, page }) => {
    await story.open('recipes-overview--dark', { mode: 'dark' })
    await expect(
      page.getByRole('heading', { name: `Where to, ${DEMO_USER_FIRST_NAME}?` }),
    ).toBeVisible()
    await page.setViewportSize({ width: 834, height: 1194 })
    await story.open('recipes-overview--portrait', { mode: 'dark' })
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    const box = (await tabs.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(834)
  })

  test('Answer quality saves itself as a PNG, and offers none while numbers are hidden', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const card = page.getByRole('region', { name: 'Answer quality' })
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      card.getByRole('button', { name: 'Download as PNG' }).click(),
    ])
    expect(download.suggestedFilename()).toBe('answer-quality.png')
    const look = await lookAtPng(page, download)
    expect(look.colours).toBeGreaterThan(5)
    await page.getByRole('button', { name: 'Hide numbers' }).click()
    await expect(card.getByRole('button', { name: 'Download as PNG' })).toHaveCount(0)
  })
})
