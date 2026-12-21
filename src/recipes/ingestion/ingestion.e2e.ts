import type { Page } from '@playwright/test'
import { expect, test } from '../../../tests/story'
import { findCutOff } from '../../../tests/layout'

const id = (name: string) => `recipes-ingestion--${name}`
const table = (page: Page) => page.getByRole('table', { name: 'Ingestion sources' })
const bodyRows = (page: Page) => table(page).locator('tbody tr')
const row = (page: Page, name: string) => bodyRows(page).filter({ hasText: name })
const details = (page: Page) => page.getByRole('button', { name: /details$/ })

test.describe('Recipes/Ingestion, the band', () => {
  test('says what is failing, and Details opens the four figures', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(page.getByRole('heading', { level: 1, name: 'Ingestion' })).toBeVisible()
    await expect(details(page)).toHaveText(/1 failing · Show details/)
    const strip = page.getByRole('group', { name: 'Ingestion details' })
    await expect(strip).toBeHidden()

    await details(page).click()
    await expect(details(page)).toHaveAttribute('aria-expanded', 'true')
    await expect(details(page)).toHaveText(/Hide details/)
    for (const label of ['Documents', 'Sources syncing', 'Added this week', 'Last sync']) {
      await expect(strip.getByText(label, { exact: true })).toBeVisible()
    }
    await expect(strip).toContainText('1,171')
    await expect(strip).toContainText('13 of 14')
    await expect(strip).toContainText('1 failing: Pricing sheets API')
  })

  test('opens the wizard with the source type selected by the page action', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await expect(page.getByRole('button', { name: 'Schedule a sync' })).toBeVisible()
    await page.getByRole('button', { name: 'Connect an API' }).click()
    await expect(page.getByRole('radio', { name: /Connect an API/ })).toBeChecked()
    await page.getByRole('button', { name: 'Close and discard this source' }).click()
    await page.getByRole('button', { name: 'Upload documents' }).click()
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Add a source')
    await expect(page.getByRole('radio', { name: /Upload documents/ })).toBeChecked()
  })

  test('Details open starts with the strip showing', async ({ story, page }) => {
    await story.open(id('details-open'))
    await expect(page.getByRole('group', { name: 'Ingestion details' })).toBeVisible()
  })
})

test.describe('Recipes/Ingestion, the grid', () => {
  test('lists eight sources a page, newest sync first, with pages under them', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await expect(page.getByText('14 connected, 1 failing')).toBeVisible()
    await expect(bodyRows(page)).toHaveCount(8)
    await expect(page.getByRole('columnheader', { name: /Last sync/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    await page.getByRole('button', { name: 'Next', exact: false }).last().click()
    await expect(bodyRows(page)).toHaveCount(6)
  })

  test('sorting by Source puts the list in A to Z order', async ({ story, page }) => {
    await story.open(id('default'))
    await table(page).getByRole('button', { name: 'Source', exact: true }).click()
    await expect(page.getByRole('columnheader', { name: /Source/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    await expect(bodyRows(page).first()).toContainText('Data retention rules')
  })

  test('the Filters panel narrows by status and type, and its picks show as chips', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: /^Filters/ }).click()
    const panel = page.getByRole('region', { name: 'Filters' })
    await panel.getByRole('checkbox', { name: /^Failing/ }).check()
    await expect(bodyRows(page)).toHaveCount(1)
    await expect(bodyRows(page).first()).toContainText('Pricing sheets API')
    await expect(page.getByTitle('status: Failing', { exact: true })).toBeVisible()

    await panel.getByRole('checkbox', { name: /^Failing/ }).uncheck()
    await panel.getByRole('checkbox', { name: /^Website/ }).check()
    await expect(bodyRows(page)).toHaveCount(3)
  })

  test('a search that finds nothing says so, and Clear all brings the rows back', async ({
    story,
    page,
  }) => {
    await story.open(id('no-match'))
    await expect(page.getByText('No sources match')).toBeVisible()
    await page.getByRole('button', { name: 'Clear all filters' }).click()
    await expect(bodyRows(page)).toHaveCount(8)
  })

  test('selecting rows shows the bulk bar; Sync now starts them', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('checkbox', { name: 'Select Pricing sheets API' }).check()
    await page.getByRole('checkbox', { name: 'Select Release notes' }).check()
    await expect(page.getByText('2 selected')).toBeVisible()
    await page.getByRole('button', { name: 'Sync now', exact: true }).click()
    await expect(page.locator('[data-sonner-toast] [data-title]').first()).toHaveText(
      'Sync started for 2 sources',
    )
    await expect(row(page, 'Pricing sheets API')).toContainText('Syncing')
    await expect(details(page)).toHaveText(/^Show details/)

    await page.getByRole('checkbox', { name: 'Select all rows on this page' }).check()
    await expect(page.getByText('8 selected')).toBeVisible()
    await page.getByRole('button', { name: 'Clear', exact: true }).click()
    await expect(page.getByText('8 selected')).toHaveCount(0)
  })

  test('each row has Sync now, Edit and More', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'Sync Pricing sheets API now' }).click()
    await expect(page.locator('[data-sonner-toast] [data-title]').first()).toHaveText(
      'Sync started for Pricing sheets API',
    )
    await expect(row(page, 'Pricing sheets API')).toContainText('Syncing')
    await expect(page.getByRole('button', { name: 'More for Vendor contracts' })).toBeVisible()
    await page.getByRole('button', { name: 'Edit Vendor contracts' }).click()
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Edit source')
    await expect(page.getByRole('textbox', { name: 'Source name' })).toHaveValue('Vendor contracts')
  })

  test('Export offers CSV and JSON', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: /^Export/ }).click()
    await expect(page.getByRole('menuitem', { name: /CSV/ })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: /JSON/ })).toBeVisible()
  })

  test('an empty tenant is offered Upload documents', async ({ story, page }) => {
    await story.open(id('empty'))
    await expect(page.getByText('Nothing in Ingestion yet')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Upload documents' })).toHaveCount(2)
  })

  test('nothing is cut off at 1024 or at 834', async ({ story, page }) => {
    for (const width of [1024, 834]) {
      await page.setViewportSize({ width, height: 900 })
      await story.open(id('default'))
      await expect(bodyRows(page)).toHaveCount(8)
      expect(await findCutOff(page)).toEqual([])
    }
  })
})

test.describe('Recipes/Ingestion, the source wizard', () => {
  test('skips connection for documents, allows review edits, and keeps the draft after a failed save', async ({
    story,
    page,
  }) => {
    await story.open(id('create-source'))
    const heading = (name: string) => page.getByRole('heading', { level: 2, name })
    const name = page.getByRole('textbox', { name: 'Source name' })
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    const notified = (message: string) =>
      page.locator('[data-sonner-toast] [data-title]').getByText(message)

    await expect(page.getByRole('list', { name: 'Steps' })).not.toContainText('Connect')
    await button('Next').click()
    await expect(heading('Schedule')).toBeFocused()
    await button('Next').click()
    await button('Add source').click()
    await expect(notified('Enter a source name before saving.')).toBeVisible()
    await expect(heading('Review')).toBeVisible()

    await button('Edit source').click()
    await expect(heading('Source')).toBeFocused()
    await name.fill('Release notes')
    // A step opened from Review goes straight back to it.
    await button('Back to Review').click()
    await expect(heading('Review')).toBeFocused()
    await button('Edit schedule').click()
    await expect(heading('Schedule')).toBeFocused()
    await page.getByRole('combobox', { name: 'Sync frequency' }).click()
    await page.getByRole('option', { name: 'Daily' }).click()
    await button('Back to Review').click()
    await expect(page.locator('form')).toContainText('Daily')
    await button('Add source').click()
    await expect(button('Saving…')).toBeDisabled()
    await expect(
      notified('A source with that name already exists. Choose another name.'),
    ).toBeVisible()
    await expect(heading('Review')).toBeVisible()
    await expect(page.locator('form')).toContainText('Release notes')

    await button('Edit source').click()
    await expect(name).toHaveValue('Release notes')
    await name.fill('A new document source')
    await button('Back to Review').click()
    await expect(page.locator('form')).toContainText('Daily')
    await button('Add source').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Ingestion' })).toBeVisible()
    await expect(notified('Source added')).toBeVisible()
    await expect(page.getByText('15 connected, 1 failing')).toBeVisible()
  })

  test('loads an existing source and saves edits in place', async ({ story, page }) => {
    await story.open(id('edit-source'))
    const name = page.getByRole('textbox', { name: 'Source name' })
    await expect(name).toHaveValue('Pricing sheets API')
    await name.fill('Updated pricing sheets')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Connect', exact: true })).toBeVisible()
    await page
      .getByRole('textbox', { name: 'API URL (optional)' })
      .fill('https://example.com/prices')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Save changes', exact: true }).click()

    await expect(row(page, 'Updated pricing sheets')).toBeVisible()
    await expect(row(page, 'Pricing sheets API')).toHaveCount(0)
    await page.getByRole('button', { name: 'Edit Updated pricing sheets' }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'API URL (optional)' })).toHaveValue(
      'https://example.com/prices',
    )
  })
})
