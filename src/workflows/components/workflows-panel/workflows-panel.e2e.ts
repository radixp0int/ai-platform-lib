import { expect, test } from '../../../../tests/story'

test.describe('WorkflowsPanel', () => {
  test('groups workflows by where their run stands', async ({ story }) => {
    const root = await story.open('workflows-components-workflows-panel--default')
    await expect(root).toContainText(/Needs you.*Waiting on someone.*Running.*Idle/)
    await expect(root.getByRole('link', { name: /All workflows/ })).toContainText(
      '5 workflows · 1 need you',
    )
    await expect(root.getByRole('link', { name: /Capacity plan/ })).toContainText(
      'Failed: Forecast demand',
    )
  })

  test('search narrows by name, and says when there is none', async ({ story, page }) => {
    await story.open('workflows-components-workflows-panel--default')
    const search = page.getByRole('searchbox', { name: 'Find a workflow' })
    await search.fill('supplier')
    await expect(page.getByRole('link')).toHaveCount(2)
    await search.fill('zzz')
    await expect(page.getByText('No workflow called “zzz”.')).toBeVisible()
  })

  test('marks the workflow being viewed', async ({ story, page }) => {
    await story.open('workflows-components-workflows-panel--current-workflow')
    await expect(page.getByRole('link', { name: /Supplier onboarding/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('the flyout lists only what needs you', async ({ story, page }) => {
    await story.open('workflows-components-workflows-panel--flyout')
    await expect(page.getByRole('link')).toHaveCount(3)
  })
})
