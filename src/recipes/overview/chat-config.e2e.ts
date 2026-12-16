import { expect, test } from '../../../tests/story'

test.describe('Overview chat configurations', () => {
  test('creates a RAG config, assigns a reusable prompt, and retains edits across tabs', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await tabs.getByRole('tab', { name: 'Config', exact: true }).click()
    const configs = page.getByRole('table', { name: 'RAG chat configurations' })
    const templates = page.getByRole('table', { name: 'Prompt templates', exact: true })
    await expect(configs.locator('tbody tr')).toHaveCount(3)
    await page.getByRole('button', { name: 'Create chat config', exact: true }).click()
    const form = page.getByRole('dialog', { name: 'Create chat configuration', exact: true })
    await expect(form.getByRole('button', { name: 'Save chat config' })).toBeDisabled()
    await form.getByRole('textbox', { name: 'Configuration name' }).fill('Support desk')
    await form.getByRole('combobox', { name: 'Model', exact: true }).click()
    await page.getByRole('option', { name: 'GPT-4.1 mini', exact: true }).click()
    await form.getByRole('combobox', { name: 'Knowledge source' }).click()
    await page.getByRole('option', { name: 'Policy documents', exact: true }).click()
    await form.getByRole('spinbutton', { name: 'Temperature', exact: true }).fill('0.3')
    await form.getByRole('spinbutton', { name: 'Retrieved chunks (top K)' }).fill('4')
    await form.getByRole('spinbutton', { name: 'Max output tokens' }).fill('1024')
    await form.getByRole('checkbox', { name: 'Grounded answers', exact: true }).check()
    await form.getByRole('button', { name: 'Save chat config' }).click()
    await expect(form).toHaveCount(0)
    const support = configs.getByRole('row').filter({ hasText: 'Support desk' })
    await expect(support).toContainText('GPT-4.1 mini')
    await expect(support).toContainText('Top 4 chunks')
    await expect(support).toContainText('Grounded answers')

    await page.getByRole('button', { name: 'Create prompt template', exact: true }).click()
    const prompt = page.getByRole('dialog', { name: 'Create prompt template', exact: true })
    await prompt.getByRole('textbox', { name: 'Template name' }).fill('Support answers')
    await prompt
      .getByRole('textbox', { name: 'Prompt instructions' })
      .fill('Use {{context}} to answer {{question}} and give a source.')
    await prompt.getByRole('checkbox', { name: 'Support desk', exact: true }).check()
    await prompt.getByRole('button', { name: 'Save prompt template' }).click()
    await expect(support).toContainText('Support answers')
    await expect(templates.getByRole('row').filter({ hasText: 'Support answers' })).toContainText(
      'Support desk',
    )

    await templates
      .getByRole('button', { name: 'Edit and assign for Support answers', exact: true })
      .click()
    const editPrompt = page.getByRole('dialog', { name: 'Edit prompt template', exact: true })
    await editPrompt.getByRole('checkbox', { name: 'Support desk', exact: true }).uncheck()
    await editPrompt.getByRole('checkbox', { name: 'Policy assistant', exact: true }).check()
    await editPrompt.getByRole('button', { name: 'Save prompt template' }).click()
    await expect(support).not.toContainText('Support answers')
    await expect(support).toContainText('Grounded answers')
    await expect(configs.getByRole('row').filter({ hasText: 'Policy assistant' })).toContainText(
      'Support answers',
    )

    await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
    await tabs.getByRole('tab', { name: 'Config', exact: true }).click()
    await expect(configs.locator('tbody tr')).toHaveCount(4)
    await configs.getByRole('button', { name: 'Edit for Support desk', exact: true }).click()
    const editConfig = page.getByRole('dialog', { name: 'Edit chat configuration', exact: true })
    await expect(
      editConfig.getByRole('spinbutton', { name: 'Temperature', exact: true }),
    ).toHaveValue('0.3')
    await expect(
      editConfig.getByRole('spinbutton', { name: 'Retrieved chunks (top K)' }),
    ).toHaveValue('4')
    await expect(
      editConfig.getByRole('checkbox', { name: 'Support answers', exact: true }),
    ).not.toBeChecked()
    await editConfig.getByRole('checkbox', { name: 'Concise policy answers', exact: true }).check()
    await editConfig.getByRole('button', { name: 'Save chat config' }).click()
    await expect(support).toContainText('Concise policy answers')
    await expect(
      templates.getByRole('row').filter({ hasText: 'Concise policy answers' }),
    ).toContainText('Support desk')
  })

  test('invalid retrieval values cannot be saved and cancel discards the draft', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: 'Config', exact: true })
      .click()
    await page.getByRole('button', { name: 'Create chat config', exact: true }).click()
    const form = page.getByRole('dialog', { name: 'Create chat configuration', exact: true })
    await form.getByRole('textbox', { name: 'Configuration name' }).fill('Invalid draft')
    await form.getByRole('spinbutton', { name: 'Retrieved chunks (top K)' }).fill('0')
    await form.getByRole('button', { name: 'Save chat config' }).click()
    await expect(form).toBeVisible()
    expect(
      await form
        .getByRole('spinbutton', { name: 'Retrieved chunks (top K)' })
        .evaluate((input) => (input as HTMLInputElement).validity.valid),
    ).toBe(false)
    await form.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(
      page.getByRole('table', { name: 'RAG chat configurations' }).locator('tbody tr'),
    ).toHaveCount(3)
  })
})
