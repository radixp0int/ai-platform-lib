import { expect, test } from '../../../../tests/story'

// Each chart an answer can carry, drawn from its fence inside the Markdown.
test.describe('Chat charts', () => {
  for (const id of ['mermaid-chart']) {
    test(`a mermaid xychart fence draws as a chart: ${id}`, async ({ story, page }) => {
      await story.open(`chat-charts--${id}`)
      const chart = page.getByRole('img', { name: 'Chart' })
      await expect(chart.locator('svg')).toBeVisible()
      await expect(page.getByRole('figure')).not.toContainText('error')
    })
  }

  test('a chart fence draws as bars', async ({ story, page }) => {
    await story.open('chat-charts--bar-chart')
    await expect(page.getByRole('group', { name: 'Tickets closed per week' })).toBeVisible()
  })

  test('a chart fence draws as stacked bars', async ({ story, page }) => {
    await story.open('chat-charts--stacked-bar-chart')
    await expect(
      page.getByRole('group', { name: 'Tickets closed per week, by channel' }),
    ).toBeVisible()
    await expect(page.getByText('nearly doubled')).toBeVisible()
  })

  test('a chart fence draws as bars with a line over them', async ({ story, page }) => {
    await story.open('chat-charts--bar-and-line-chart')
    await expect(
      page.getByRole('group', { name: 'Documents ingested, with the three-week average' }),
    ).toBeVisible()
    await expect(page.locator('[data-series="Three-week average"]')).toBeVisible()
  })

  test('a chart fence draws bars on their side', async ({ story, page }) => {
    await story.open('chat-charts--horizontal-bar-chart')
    await expect(page.getByRole('list', { name: 'Answers by source type' })).toBeVisible()
  })

  test('a chart fence draws as lines', async ({ story, page }) => {
    await story.open('chat-charts--line-chart')
    await expect(page.getByRole('group', { name: 'Time to first reply' })).toBeVisible()
  })

  test('a chart fence draws as areas, one shaded or several stacked', async ({ story, page }) => {
    await story.open('chat-charts--area-chart')
    await expect(page.getByRole('group', { name: 'Questions answered per day' })).toBeVisible()
    await story.open('chat-charts--stacked-area-chart')
    await expect(page.locator('[data-series="Phone"]')).toBeVisible()
  })

  test('a chart fence draws as a pie, and as a donut', async ({ story, page }) => {
    await story.open('chat-charts--pie-chart')
    await expect(page.getByRole('group', { name: 'Tickets by channel this month' })).toBeVisible()
    await story.open('chat-charts--donut-chart')
    await expect(page.getByRole('group', { name: 'Answers by source' })).toBeVisible()
  })

  test('a chart fence draws as a scatter plot, one series or three', async ({ story, page }) => {
    await story.open('chat-charts--scatter-chart')
    await expect(page.locator('[data-point]')).toHaveCount(8)
    await story.open('chat-charts--grouped-scatter-chart')
    await expect(page.locator('[data-point]')).toHaveCount(15)
  })

  test('a chart fence draws as a heatmap', async ({ story, page }) => {
    await story.open('chat-charts--heatmap')
    await expect(
      page.getByRole('group', { name: 'Tickets opened by weekday and hour' }),
    ).toBeVisible()
    await expect(page.getByText('Tuesday from 10:00 to 12:00')).toBeVisible()
  })

  test('a heatmap still arriving holds a placeholder', async ({ story, page }) => {
    await story.open('chat-charts--streaming')
    await expect(page.getByRole('figure')).toContainText('Drawing chart')
  })

  test('a kind it cannot draw is shown as source', async ({ story, page }) => {
    await story.open('chat-charts--cannot-draw')
    await expect(page.getByRole('figure')).toContainText('can’t be drawn here yet')
    await expect(page.getByRole('figure')).toContainText('pie title')
  })
})
