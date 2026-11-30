import { expect, test } from '../../../tests/story'

test.describe('GridCard', () => {
  test('is a region named by its title, holding the grid', async ({ story, page }) => {
    await story.open('components-grid-card--default')
    const card = page.getByRole('region', { name: 'Sources' }).first()
    await expect(card.getByText('3 connected, all syncing')).toBeVisible()
    await expect(card.getByRole('table')).toBeVisible()
  })

  test('draws no line when there is none', async ({ story, page }) => {
    await story.open('components-grid-card--title-only')
    await expect(page.getByText('3 connected, all syncing')).toHaveCount(0)
  })

  test('lifts over a page band', async ({ story, page }) => {
    await story.open('components-grid-card--over-a-page-band')
    const heading = page.getByRole('heading', { name: 'Sources' })
    const title = page.getByRole('heading', { name: 'Ingestion' })
    expect((await heading.boundingBox())!.y).toBeGreaterThan((await title.boundingBox())!.y)
  })
})
