import { expect, test } from '../../../../tests/story'

test.describe('A2uiSurface', () => {
  test('draws the agent’s form as a region, filled from its data', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--form')
    const form = page.getByRole('region', { name: 'Assistant form' })
    await expect(form.getByRole('heading', { name: 'Report a delivery problem' })).toBeVisible()
    await expect(form).toContainText('PO-4821')
    await expect(form.getByRole('radio', { name: /Damaged/ })).toBeChecked()
    await expect(form.getByRole('checkbox', { name: 'Ask for a replacement' })).toBeChecked()
  })

  test('a press sends what the form says, then locks it', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--form')
    await page.getByRole('radio', { name: /Short/ }).check()
    await page.getByRole('textbox', { name: 'Anything to add?' }).fill('Two boxes missing')
    await page.getByRole('button', { name: 'Send report' }).click()

    await expect(page.getByText(/The agent received/)).toContainText(
      '{"order":"PO-4821","reason":"short","note":"Two boxes missing","replace":true}',
    )
    await expect(page.getByRole('status')).toHaveText('Sent. Waiting for the assistant…')
    await expect(page.getByRole('button', { name: 'Send report' })).toBeDisabled()
    await expect(page.getByRole('textbox', { name: 'Anything to add?' })).toBeDisabled()
  })

  test('the agent’s answer redraws the surface and unlocks it', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--answered')
    await page.getByRole('button', { name: 'Send report' }).click()
    await expect(page.getByText('Report RET-2041 is filed.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Send report' })).toHaveCount(0)
    await expect(page.getByText('Sent. Waiting for the assistant…')).toHaveCount(0)
  })

  test('takes a number, a date and several choices', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--inputs')
    await expect(page.getByRole('textbox', { name: 'Pallets' })).toHaveAttribute(
      'inputmode',
      'decimal',
    )
    await expect(page.getByRole('textbox', { name: 'Collection day' })).toHaveValue('Dec 4, 2026')
    const lift = page.getByRole('checkbox', { name: 'A tail lift' })
    await lift.check()
    await expect(lift).toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'A loading dock' })).toBeChecked()
  })

  test('holds the space until the root arrives', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--loading')
    await expect(page.getByLabel('Loading')).toHaveAttribute('aria-busy', 'true')
    await expect(page.getByRole('region', { name: 'Assistant form' })).toHaveCount(0)
  })

  test('draws a component the host added to the catalog', async ({ story, page }) => {
    await story.open('chat-components-a2uisurface--own-catalog')
    await expect(page.getByRole('region', { name: 'Assistant form' })).toContainText('28 of 40')
  })
})
