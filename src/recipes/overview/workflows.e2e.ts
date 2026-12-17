import { expect, test } from '../../../tests/story'
import { DEFAULT_TENANT_ID } from '../../fixtures/platform/tenants'
import { APP_NAME } from '../../fixtures/platform/user'

test.describe('Overview workflow management', () => {
  test('filters workflows and opens the selected run live or in details', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await tabs.getByRole('tab', { name: /^Workflows/ }).click()
    const table = page.getByRole('table', { name: 'Overview workflows' })
    await expect(table.locator('tbody tr')).toHaveCount(10)
    await page
      .getByRole('group', { name: 'Workflow view' })
      .getByRole('button', { name: 'Live runs', exact: true })
      .click()
    await expect(table.getByRole('button', { name: /^No live run for/ })).toHaveCount(0)
    await page.getByRole('searchbox', { name: 'Search workflows' }).fill('Invoice processing')
    await expect(table.locator('tbody tr')).toHaveCount(1)
    await table.getByRole('button', { name: 'View details for Invoice processing' }).click()
    const details = page.getByRole('dialog', { name: 'Invoice processing', exact: true })
    await expect(details.getByRole('region', { name: 'Workflow stages' })).toContainText(
      'Exceptions',
    )
    await details.getByRole('link', { name: 'Run details', exact: true }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Run 5512 · INV-20418 · Northwind Supply' }),
    ).toBeVisible()
    await expect(
      page
        .getByRole('group', { name: 'View' })
        .getByRole('button', { name: 'Details', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await story.open('recipes-overview--default')
    await tabs.getByRole('tab', { name: /^Workflows/ }).click()
    await page.getByRole('link', { name: 'Open live run for Vendor contract review' }).click()
    await expect(
      page
        .getByRole('group', { name: 'View' })
        .getByRole('button', { name: 'Canvas', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  test('creates and edits a draft, retaining it across Overview tabs', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await tabs.getByRole('tab', { name: /^Workflows/ }).click()
    await page.getByRole('button', { name: 'Create workflow', exact: true }).click()
    const form = page.getByRole('dialog', { name: 'Create workflow', exact: true })
    await expect(form.getByRole('button', { name: 'Save workflow draft' })).toBeDisabled()
    await form.getByRole('textbox', { name: 'Workflow name' }).fill('Document review')
    await form
      .getByRole('textbox', { name: 'Description', exact: true })
      .fill('Review uploaded documents before publishing.')
    await form.getByRole('textbox', { name: 'Starts when' }).fill('A document is uploaded')
    await form.getByRole('textbox', { name: 'Workflow stages' }).fill('Intake\nReview\nPublish')
    await form.getByRole('button', { name: 'Save workflow draft' }).click()
    const table = page.getByRole('table', { name: 'Overview workflows' })
    await expect(table.locator('tbody tr')).toHaveCount(11)
    const row = table.getByRole('row').filter({ hasText: 'Document review' })
    await expect(row).toContainText('Draft definition')
    await expect(
      row.getByRole('button', { name: 'No live run for Document review' }),
    ).toBeDisabled()
    await row.getByRole('button', { name: 'View details for Document review' }).click()
    const details = page.getByRole('dialog', { name: 'Document review', exact: true })
    await expect(
      details.getByRole('region', { name: 'Workflow stages' }).getByRole('listitem'),
    ).toHaveCount(3)
    await details.getByRole('button', { name: 'Edit definition', exact: true }).click()
    const editor = page.getByRole('dialog', { name: 'Edit workflow definition', exact: true })
    await editor
      .getByRole('textbox', { name: 'Workflow name' })
      .fill('Document review and approval')
    await editor
      .getByRole('textbox', { name: 'Workflow stages' })
      .fill('Intake\nReview\nApprove\nPublish')
    await editor.getByRole('button', { name: 'Save workflow draft' }).click()
    await page
      .getByRole('group', { name: 'Workflow view' })
      .getByRole('button', { name: 'Drafts', exact: true })
      .click()
    await expect(table.locator('tbody tr')).toHaveCount(1)
    await expect(table).toContainText('Document review and approval')
    await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
    await tabs.getByRole('tab', { name: /^Workflows/ }).click()
    await expect(table).toContainText('Document review and approval')
  })

  test('editing a definition keeps the existing live run available', async ({ story, page }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: /^Workflows/ })
      .click()
    await page
      .getByRole('button', { name: 'Edit workflow Vendor contract review', exact: true })
      .click()
    const editor = page.getByRole('dialog', { name: 'Edit workflow definition', exact: true })
    await editor
      .getByRole('textbox', { name: 'Workflow name' })
      .fill('Vendor contract review vNext')
    await editor.getByRole('button', { name: 'Save workflow draft' }).click()
    const row = page
      .getByRole('table', { name: 'Overview workflows' })
      .getByRole('row')
      .filter({ hasText: 'Vendor contract review vNext' })
    await expect(row).toContainText('Draft definition')
    await expect(row).toContainText('Needs you')
    await expect(
      row.getByRole('link', { name: 'Open live run for Vendor contract review vNext' }),
    ).toHaveAttribute(
      'href',
      `/t/${DEFAULT_TENANT_ID}/workflows/vendor-contract-review/runs/4821?view=canvas`,
    )
    await row.getByRole('link', { name: 'Open live run for Vendor contract review vNext' }).click()
    await page
      .getByRole('banner')
      .first()
      .getByRole('link', { name: `${APP_NAME}, go to Home` })
      .click()
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: /^Workflows/ })
      .click()
    await expect(page.getByRole('table', { name: 'Overview workflows' })).toContainText(
      'Vendor contract review vNext',
    )
  })
})
