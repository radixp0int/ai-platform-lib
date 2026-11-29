import { expect, test } from '../../../../tests/story'

test.describe('RunBand', () => {
  test('heads the run with its trail, title, status and facts', async ({ story, page }) => {
    await story.open('workflows-components-run-band--default')
    await expect(page.getByRole('link', { name: 'Vendor contract review' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Run R-2041')
    await expect(page.getByText('Needs you', { exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Stage 3 of 4 · Approve' })).toBeVisible()
  })

  test('the view toggle changes views', async ({ story, page }) => {
    await story.open('workflows-components-run-band--default')
    const canvas = page.getByRole('button', { name: 'Canvas' })
    await canvas.click()
    await expect(canvas).toHaveAttribute('aria-pressed', 'true')
  })

  test('counters are buttons', async ({ story, page }) => {
    await story.open('workflows-components-run-band--failed')
    await expect(page.getByRole('button', { name: '1 failed step' })).toBeVisible()
  })

  test('a long run captions its bar', async ({ story, page }) => {
    await story.open('workflows-components-run-band--long-run')
    await expect(page.getByText('Stage 8 of 14 · Reconcile', { exact: true })).toBeVisible()
  })
})
