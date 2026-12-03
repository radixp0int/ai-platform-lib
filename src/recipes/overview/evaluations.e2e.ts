import { expect, test } from '../../../tests/story'

test.describe('Overview Evals', () => {
  test('has three tables and reviews generated questions and expected answers before adding them', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    const tabs = page.getByRole('tablist', { name: 'Sections' })
    await tabs.getByRole('tab', { name: /^Evals/ }).click()
    await expect(page.getByRole('table')).toHaveCount(3)
    const cases = page.getByRole('table', { name: 'Evaluation test cases', exact: true })
    const suites = page.getByRole('table', { name: 'Evaluation test suites', exact: true })
    await expect(cases.locator('tbody tr')).toHaveCount(4)
    await page.getByRole('button', { name: 'Generate tests', exact: true }).click()
    const generator = page.getByRole('dialog', { name: 'Generate test cases', exact: true })
    await generator.getByRole('textbox', { name: 'Topic or document' }).fill('Expense policy')
    await generator
      .getByRole('textbox', { name: 'Reference facts' })
      .fill(
        'Receipts must be submitted within 30 days.\nFlights under six hours are economy class.',
      )
    await generator.getByRole('button', { name: 'Generate draft tests' }).click()
    await expect(cases.locator('tbody tr')).toHaveCount(4)
    const first = generator.getByRole('region', { name: 'Draft test 1', exact: true })
    await expect(first.getByRole('textbox', { name: 'Expected answer' })).toHaveValue(
      'Receipts must be submitted within 30 days.',
    )
    await first
      .getByRole('textbox', { name: 'Question', exact: true })
      .fill('What is the expense receipt deadline?')
    await generator.getByRole('checkbox', { name: 'Add draft test 2', exact: true }).uncheck()
    await generator.getByRole('combobox', { name: 'Add to suite' }).click()
    await page.getByRole('option', { name: 'Policy answers', exact: true }).click()
    await generator.getByRole('button', { name: 'Add reviewed tests (1)', exact: true }).click()
    await expect(cases.locator('tbody tr')).toHaveCount(5)
    await expect(cases).toContainText('What is the expense receipt deadline?')
    await expect(
      suites
        .getByRole('row')
        .filter({ hasText: 'Policy answers' })
        .getByRole('cell', { name: '3', exact: true }),
    ).toBeVisible()
    await tabs.getByRole('tab', { name: 'Overview', exact: true }).click()
    await tabs.getByRole('tab', { name: /^Evals/ }).click()
    await expect(cases).toContainText('What is the expense receipt deadline?')
  })

  test('creates a question/expected-answer case and groups it in a suite with a chat config', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: /^Evals/ })
      .click()
    await page.getByRole('button', { name: 'Create test case', exact: true }).click()
    const form = page.getByRole('dialog', { name: 'Create test case', exact: true })
    await expect(form.getByRole('button', { name: 'Save test case' })).toBeDisabled()
    await form
      .getByRole('textbox', { name: 'Question', exact: true })
      .fill('How should missing information be handled?')
    await form
      .getByRole('textbox', { name: 'Expected answer' })
      .fill('State that the context does not contain the answer.')
    await form.getByRole('button', { name: 'Save test case' }).click()
    await page.getByRole('button', { name: 'Create test suite', exact: true }).click()
    const suite = page.getByRole('dialog', { name: 'Create test suite', exact: true })
    await suite.getByRole('textbox', { name: 'Suite name' }).fill('Smoke checks')
    await suite.getByRole('combobox', { name: 'Chat configuration' }).click()
    await page.getByRole('option', { name: 'Policy assistant', exact: true }).click()
    await suite
      .getByRole('checkbox', { name: 'How should missing information be handled?', exact: true })
      .check()
    await suite.getByRole('button', { name: 'Save suite', exact: true }).click()
    const suites = page.getByRole('table', { name: 'Evaluation test suites', exact: true })
    await expect(suites.getByRole('row').filter({ hasText: 'Smoke checks' })).toContainText(
      'Policy assistant',
    )
    await page.getByRole('button', { name: 'Queue evaluation', exact: true }).click()
    const queue = page.getByRole('dialog', { name: 'Queue evaluation', exact: true })
    await queue.getByRole('combobox', { name: 'Test suite' }).click()
    await page.getByRole('option', { name: 'Smoke checks · 1 test', exact: true }).click()
    await queue.getByRole('button', { name: 'Queue run', exact: true }).click()
    const run = page
      .getByRole('table', { name: 'Evaluation runs', exact: true })
      .locator('tbody tr')
      .first()
    await expect(run).toContainText('Smoke checks')
    await expect(run).toContainText('Queued')
    await run.getByRole('button', { name: /^View results for/ }).click()
    await expect(
      page.getByRole('dialog', { name: 'Results · Smoke checks', exact: true }),
    ).toContainText('no score has been recorded')
  })

  test('results compare expected versus actual answers and test search finds the expected text', async ({
    story,
    page,
  }) => {
    await story.open('recipes-overview--default')
    await page
      .getByRole('tablist', { name: 'Sections' })
      .getByRole('tab', { name: /^Evals/ })
      .click()
    await page.getByRole('searchbox', { name: 'Search test cases' }).fill('30 days')
    await expect(
      page.getByRole('table', { name: 'Evaluation test cases', exact: true }).locator('tbody tr'),
    ).toHaveCount(1)
    await page
      .getByRole('table', { name: 'Evaluation runs', exact: true })
      .getByRole('button', { name: 'View results for eval-204', exact: true })
      .click()
    const results = page.getByRole('dialog', { name: 'Results · Policy answers', exact: true })
    await expect(results).toContainText('50% · 1 of 2 tests passed')
    await expect(results.getByText('Expected answer', { exact: true })).toHaveCount(2)
    await expect(results.getByText('Actual answer', { exact: true })).toHaveCount(2)
    await expect(
      results.getByText('Submit receipts within 60 days.', { exact: true }),
    ).toBeVisible()
    await expect(
      results.getByText('Submit receipts within 30 days of the expense.', { exact: true }),
    ).toBeVisible()
  })
})
