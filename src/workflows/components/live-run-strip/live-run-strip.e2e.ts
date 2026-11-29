import { expect, test } from '../../../../tests/story'

test.describe('LiveRunStrip', () => {
  test('is a region that says where the run stands, with Review', async ({ story, page }) => {
    await story.open('workflows-components-live-run-strip--needs-you')
    const strip = page.getByRole('region', { name: 'Live run' })
    await expect(strip).toContainText('Live run · Harbor Street Supply Co.')
    await expect(strip.getByRole('img', { name: 'Stage 3 of 4' })).toBeVisible()
    await expect(strip.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '#review')
  })

  test('a run that needs nobody offers no Review', async ({ story, page }) => {
    await story.open('workflows-components-live-run-strip--running')
    await expect(page.getByRole('link', { name: 'Review' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Open live run' })).toBeVisible()
  })

  test('keeps every action on a narrow strip', async ({ story, page }) => {
    await story.open('workflows-components-live-run-strip--narrow')
    for (const name of ['Review', 'Run details', 'Open live run']) {
      await expect(page.getByRole('link', { name })).toBeVisible()
    }
  })
})
