import type { Locator, Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

const id = (name: string) => `recipes-workflow-run--${name}`
/** The page's toast: the last live region, after the bars that are status regions too. */
const toast = (page: Page) => page.getByRole('status').last()
const views = (page: Page) => page.getByRole('group', { name: 'View' })
const view = (page: Page, name: 'Canvas' | 'Details') => views(page).getByRole('button', { name })
const steps = (page: Page) => page.getByRole('complementary', { name: 'Steps' })
const stepButton = (page: Page, title: string) =>
  steps(page).getByRole('button', { name: new RegExp(title) })
const panel = (page: Page, title: string) => page.getByRole('region', { name: title })

test.describe('Recipes/Workflow run, the band', () => {
  test('names the run, its status and facts, with a counter for each thing to look at', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await expect(
      page.getByRole('heading', { level: 1, name: 'Run 4821 · Harbor Street Supply Co.' }),
    ).toBeVisible()
    await expect(page.getByText('Started 9:02 AM by you', { exact: false })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Stage 4 of 5 · Approve' })).toBeVisible()
    await expect(page.getByRole('button', { name: '1 needs you' })).toBeVisible()
    await expect(page.getByRole('button', { name: '1 failed step' })).toBeVisible()
    const trail = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(trail.getByRole('link', { name: 'Vendor contract review' })).toHaveAttribute(
      'href',
      /\/workflows\/vendor-contract-review$/,
    )
  })

  test('the counters filter the list', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: '1 failed step' }).click()
    await expect(steps(page).getByRole('button', { name: /^Failed 1$/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(stepButton(page, 'portal.notify')).toBeVisible()
    await expect(stepButton(page, 'Approve review memo')).toHaveCount(0)
    await page.getByRole('button', { name: '1 needs you' }).click()
    await expect(stepButton(page, 'Approve review memo')).toBeVisible()
  })

  test('More actions: view, edit, start, restart, copy, then Cancel run… which asks', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'More actions' }).click()
    const menu = page.getByRole('menu', { name: 'Actions for run 4821' })
    await expect(menu.getByRole('menuitem')).toHaveText([
      'View workflow',
      'Edit workflow',
      'Start a run',
      'Restart run',
      'Copy run link',
      'Cancel run…',
    ])
    await menu.getByRole('menuitem', { name: 'Cancel run…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Cancel run 4821?' })
    await dialog.getByRole('button', { name: 'Cancel run' }).click()
    await expect(toast(page)).toHaveText('Run 4821 canceled')
  })

  test('Pause run turns into Resume run', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'Pause run' }).click()
    await expect(page.getByRole('button', { name: 'Resume run' })).toBeVisible()
  })
})

test.describe('Recipes/Workflow run, icons', () => {
  /** An icon's drawn size, in pixels. */
  const sizeOf = (button: Locator) =>
    button.locator('svg').evaluate((svg) => {
      const box = svg.getBoundingClientRect()
      return [Math.round(box.width), Math.round(box.height)]
    })

  for (const width of [1440, 834]) {
    test(`the band’s icon-only buttons draw their icons full size at ${width}`, async ({
      story,
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await story.open(id('canvas'))
      expect(await sizeOf(page.getByRole('button', { name: 'Run log', exact: true }))).toEqual([
        14, 14,
      ])
      expect(await sizeOf(page.getByRole('button', { name: 'More actions' }))).toEqual([15, 15])
    })
  }

  test('the search icon over the step list keeps its size', async ({ story, page }) => {
    await story.open(id('default'))
    const icon = steps(page).locator('label').filter({ hasText: 'Find a step' })
    expect(await sizeOf(icon)).toEqual([14, 14])
  })
})

test.describe('Recipes/Workflow run, Details', () => {
  test('a run that needs you opens on Details with that step selected', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(view(page, 'Details')).toHaveAttribute('aria-pressed', 'true')
    await expect(stepButton(page, 'Approve review memo')).toHaveAttribute('aria-pressed', 'true')
    const step = panel(page, 'Approve review memo')
    await expect(step.getByText('Your approval is needed')).toBeVisible()
    await expect(step.getByText('Due today 2:00 PM · 3h 40m left')).toBeVisible()
    await expect(step.getByRole('tab', { name: 'Summary' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(step.getByRole('tab', { name: 'Trace' })).toHaveCount(0)
    await expect(step.getByRole('heading', { name: 'Policy exception' })).toBeVisible()
  })

  test('Request changes needs a note; Approve moves the run on', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'Request changes' }).click()
    await expect(page.getByRole('alert')).toHaveText(
      'Add a note so the agent knows what to change.',
    )
    await page.getByRole('textbox', { name: 'Note for the audit trail' }).fill('Check clause 4')
    await page.getByRole('button', { name: 'Approve', exact: true }).click()
    await expect(toast(page)).toContainText('Approved')
    await expect(page.getByRole('button', { name: '1 needs you' })).toHaveCount(0)
    await expect(page.getByText('Approved: “Check clause 4”')).toBeVisible()
  })

  test('Decline stops the run: nothing to retry, and what was queued is not run', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'Decline' }).click()
    await expect(toast(page)).toHaveText('Declined. The run stops here')
    await expect(panel(page, 'Approve review memo').getByText('Declined').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Retry step' })).toHaveCount(0)
    await expect(steps(page).getByRole('button', { name: /^Queued 0$/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible()
    // The failed system call is still the one failure.
    await expect(steps(page).getByRole('button', { name: /^Failed 1$/ })).toBeVisible()
  })

  test('a failed step opens on Trace, with Retry step on top', async ({ story, page }) => {
    await story.open(id('failed-step'))
    const step = panel(page, 'portal.notify')
    await expect(step.getByRole('tab', { name: 'Trace' })).toHaveAttribute('aria-selected', 'true')
    await expect(step.getByText('portal.notify failed')).toBeVisible()
    await expect(step.getByText('2 of 2 retries used')).toBeVisible()
    await expect(step.getByText('retry 2: portal.precheck → 401')).toBeVisible()
    await step.getByRole('button', { name: 'Retry step' }).click()
    await expect(toast(page)).toHaveText('Retrying portal.notify')
  })

  test('Open run log goes to the canvas with the log open', async ({ story, page }) => {
    await story.open(id('failed-step'))
    await page.getByRole('button', { name: 'Open run log' }).click()
    await expect(view(page, 'Canvas')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Run log', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('twelve stages: no names on the bar, finished stages folded', async ({ story, page }) => {
    await story.open(id('long-run'))
    await expect(page.getByText('Stage 8 of 12 · Contract sign-off').first()).toBeVisible()
    await expect(steps(page).getByText('7 finished stages folded')).toBeVisible()
    await expect(stepButton(page, 'Intake agent')).toHaveCount(0)
    await steps(page).getByRole('button', { name: 'Expand all' }).click()
    await expect(stepButton(page, 'Intake agent')).toBeVisible()
  })

  test('a finished run offers Run again and has nothing to pause or cancel', async ({
    story,
    page,
  }) => {
    await story.open(id('finished'))
    await expect(page.getByRole('button', { name: 'Run again' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pause run' })).toHaveCount(0)
    await expect(view(page, 'Details')).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'More actions' }).click()
    await expect(page.getByRole('menuitem', { name: /Cancel run/ })).toBeDisabled()
  })
})

test.describe('Recipes/Workflow run, Canvas', () => {
  test('draws every step, and a picked step hands over to Details', async ({ story, page }) => {
    await story.open(id('canvas'))
    await expect(page.locator('.react-flow__node-step')).toHaveCount(12)
    await expect(page.getByRole('button', { name: 'Run log', exact: true })).toBeVisible()
    await page.locator('.react-flow__node[data-id="risk-scoring"]').click()
    const preview = page.getByRole('region', { name: 'Step preview' })
    await expect(preview).toContainText('Risk scoring')
    await preview.getByRole('button', { name: 'Open in details' }).click()
    await expect(view(page, 'Details')).toHaveAttribute('aria-pressed', 'true')
    await expect(stepButton(page, 'Risk scoring')).toHaveAttribute('aria-pressed', 'true')
  })

  test('the toggle switches views', async ({ story, page }) => {
    await story.open(id('default'))
    await view(page, 'Canvas').click()
    await expect(page.locator('.react-flow__node-step')).toHaveCount(12)
    await view(page, 'Details').click()
    await expect(steps(page)).toBeVisible()
  })

  test('the run log opens from the link that asks for it', async ({ story, page }) => {
    await story.open(id('run-log-open'))
    await expect(page.locator('#wf-run-log')).toBeVisible()
  })
})

test.describe('Recipes/Workflow run, narrow', () => {
  test.use({ viewport: { width: 834, height: 1112 } })

  test('the panel is its own screen, with a way back to the list', async ({ story, page }) => {
    await story.open(id('portrait'))
    const back = page.getByRole('button', { name: 'Back to the steps' })
    await expect(back).toHaveText('Approve · 3 steps')
    await expect(page.getByRole('heading', { name: 'Approve review memo' })).toBeVisible()
    await back.click()
    await page.getByRole('button', { name: /Policy check/ }).click()
    await expect(page.getByRole('heading', { name: 'Policy check' })).toBeVisible()
    await expect(back).toBeVisible()
  })
})

test.describe('Recipes/Workflow run, in the shell and states', () => {
  test('the Workflows panel starts folded on a run', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(page.getByRole('complementary', { name: 'Workflows' })).toHaveCount(0)
  })

  test('loading, unavailable and empty say what they are', async ({ story, page }) => {
    await story.open(id('loading'))
    await expect(page.getByRole('status', { name: 'Loading the run' })).toBeVisible()
    await story.open(id('unavailable'))
    await expect(page.getByText('This run couldn’t be loaded')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    await story.open(id('empty'))
    await expect(page.getByRole('heading', { name: 'No steps yet' })).toBeVisible()
  })
})
