import type { Page } from '@playwright/test'
import { expect, test } from '../../../../tests/story'

const id = (name: string) => `recipes-workflow-detail--${name}`
const run = '/workflows/vendor-contract-review/runs/4821'
const strip = (page: Page) => page.getByRole('region', { name: 'Live run' })
const shape = (page: Page) =>
  page.getByRole('group', { name: 'How every run is built: 5 stages and 12 steps' })
const detail = (page: Page) => page.getByRole('region', { name: 'Step details' })
/** The page's toast: the last live region. */
const toast = (page: Page) => page.getByRole('status').last()

test.describe('Recipes/Workflow detail, the band and the live run', () => {
  test('names the workflow, with its facts and actions', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(
      page.getByRole('heading', { level: 1, name: 'Vendor contract review' }),
    ).toBeVisible()
    for (const term of ['Owner', 'Starts when', 'Version', 'Shape']) {
      await expect(page.getByRole('term').filter({ hasText: term })).toBeVisible()
    }
    await page.getByRole('button', { name: 'Edit workflow' }).click()
    await expect(toast(page)).toHaveText('The editor for Vendor contract review would open here')
    const trail = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(trail.getByRole('link', { name: 'Workflows' })).toHaveAttribute(
      'href',
      /\/workflows$/,
    )
  })

  test('the strip links to Review, Run details and the live run', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(strip(page)).toContainText('Live run · Harbor Street Supply Co.')
    await expect(strip(page)).toContainText('Stage 4 of 5, Approve · waiting on you')
    await expect(strip(page).getByRole('link', { name: 'Review' })).toHaveAttribute(
      'href',
      new RegExp(`${run}\\?view=details&step=approve-review-memo$`),
    )
    await expect(strip(page).getByRole('link', { name: 'Run details' })).toHaveAttribute(
      'href',
      new RegExp(`${run}\\?view=details$`),
    )
    await expect(strip(page).getByRole('link', { name: 'Open live run' })).toHaveAttribute(
      'href',
      new RegExp(`${run}\\?view=canvas$`),
    )
  })

  test('Review opens the run page on the waiting step', async ({ story, page }) => {
    await story.open(id('default'))
    await strip(page).getByRole('link', { name: 'Review' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Run 4821 · Harbor Street Supply Co.' }),
    ).toBeVisible()
    await expect(page.getByText('Your approval is needed')).toBeVisible()
  })

  test('Start a run opens the start form', async ({ story, page }) => {
    await story.open(id('default'))
    await page.getByRole('button', { name: 'Start a run' }).click()
    await expect(page.getByRole('dialog')).toContainText('Vendor contract review')
  })
})

test.describe('Recipes/Workflow detail, Overview', () => {
  test('opens on the live run’s step, with what it needs and produces', async ({ story, page }) => {
    await story.open(id('default'))
    await expect(
      shape(page).getByRole('button', { name: /^Approve review memo · Approval/ }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(detail(page).getByRole('heading', { name: 'Approve review memo' })).toBeVisible()
    await expect(detail(page).getByRole('group', { name: 'Needs' })).toContainText(
      'From Draft review memo',
    )
    await expect(detail(page).getByRole('group', { name: 'Produces' })).toContainText('decision')
  })

  test('the live run’s step shows both that it is picked and that the run is there', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    const live = shape(page).getByRole('button', { name: /^Approve review memo/ })
    const ring = () => live.evaluate((node) => getComputedStyle(node).boxShadow)
    const picked = await ring()
    await shape(page)
      .getByRole('button', { name: /^Risk scoring/ })
      .click()
    await expect.poll(ring).not.toBe(picked)
  })

  test('picking a step changes the panel, and the ends say there is nothing', async ({
    story,
    page,
  }) => {
    await story.open(id('default'))
    await shape(page)
      .getByRole('button', { name: /^Request received/ })
      .click()
    await expect(detail(page).getByRole('group', { name: 'Needs' })).toContainText(
      'Nothing: it starts the run.',
    )
    await shape(page)
      .getByRole('button', { name: /^portal\.notify/ })
      .click()
    await expect(detail(page).getByRole('group', { name: 'Produces' })).toContainText(
      'Nothing new: it sends what it was given.',
    )
    await expect(detail(page).getByRole('link', { name: 'See it in a run' })).toHaveAttribute(
      'href',
      new RegExp(`${run}\\?view=details&step=portal-notify$`),
    )
  })

  test('shows the numbers, who decides, the systems and the contract', async ({ story, page }) => {
    await story.open(id('default'))
    for (const name of ['Last 30 days', 'Who decides', 'Connected systems']) {
      await expect(page.getByRole('region', { name })).toBeVisible()
    }
    await expect(page.getByText('term_months')).toBeVisible()
  })
})

test.describe('Recipes/Workflow detail, Runs and Versions', () => {
  test('every run in the Runs tab opens its run page; the waiting one is edged', async ({
    story,
    page,
  }) => {
    await story.open(id('runs'))
    const runs = page.getByRole('region', { name: 'Runs' })
    await expect(runs.getByRole('link')).toHaveCount(8)
    await expect(runs.getByRole('link').first()).toHaveAttribute('data-tone', 'attention')
    await expect(runs.getByRole('link').first()).toHaveCSS(
      'box-shadow',
      /rgb\(203, 74, 17\) 3px 0px 0px 0px inset/,
    )
    await runs.getByRole('link', { name: /Brightwater Labs/ }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Run 4803 · Brightwater Labs' }),
    ).toBeVisible()
    await expect(page.getByText('Declined', { exact: true }).first()).toBeVisible()
  })

  test('Versions lists the history', async ({ story, page }) => {
    await story.open(id('versions'))
    const versions = page.getByRole('region', { name: 'Versions' })
    await expect(versions).toContainText('Changes start as a draft of v13')
    await expect(versions.getByRole('listitem')).toHaveCount(3)
  })
})

test.describe('Recipes/Workflow detail, narrow and states', () => {
  test('on a portrait tablet the diagram scrolls and the page does not', async ({
    story,
    page,
  }) => {
    await page.setViewportSize({ width: 834, height: 1112 })
    await story.open(id('portrait'))
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0)
    expect((await shape(page).boundingBox())!.width).toBeGreaterThanOrEqual(760)
  })

  test('loading, unavailable and empty say what they are', async ({ story, page }) => {
    await story.open(id('loading'))
    await expect(page.getByRole('status', { name: 'Loading the workflow' })).toBeVisible()
    await story.open(id('unavailable'))
    await expect(page.getByText('This workflow couldn’t be loaded')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    await story.open(id('empty'))
    await expect(page.getByRole('heading', { name: 'No runs yet' })).toBeVisible()
    await expect(strip(page)).toHaveCount(0)
  })
})
