import { lookAtPng } from '../../../tests/png'
import { expect, test } from '../../../tests/story'

test.describe('ChartBlock', () => {
  test('a heatmap fence is a figure holding the chart', async ({ story, page }) => {
    await story.open('components-chartblock--heatmap')
    await expect(page.getByRole('figure')).toContainText('Heatmap')
    await expect(
      page.getByRole('group', { name: 'Tickets opened by weekday and hour' }),
    ).toBeVisible()
  })

  test('the numbers can be shown as a table, and the chart again', async ({ story, page }) => {
    await story.open('components-chartblock--heatmap')
    await page.getByRole('button', { name: 'Show chart as a table' }).click()
    const table = page.getByRole('table', { name: 'Tickets opened by weekday and hour' })
    await expect(table.getByRole('rowheader')).toHaveCount(7)
    await expect(table.getByRole('columnheader')).toHaveCount(13)
    await page.getByRole('button', { name: 'Show chart', exact: true }).click()
    await expect(page.getByRole('group', { name: /Tickets opened/ })).toBeVisible()
  })

  test('the source can be shown and copied', async ({ story, page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await story.open('components-chartblock--heatmap')
    await page.getByRole('button', { name: 'Show chart source' }).click()
    await expect(page.getByRole('figure').locator('pre')).toContainText('"type": "heatmap"')
    await page.getByRole('button', { name: 'Copy chart source' }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('"heatmap"')
  })

  test('downloads as a PNG named for its title, at twice its size, and drawn', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--stacked-bar-chart')
    // The drawing, under the caption: what the picture is taken of.
    const drawing = page.locator('figure > div').first()
    const box = (await drawing.boundingBox())!
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download chart as PNG' }).click(),
    ])
    expect(download.suggestedFilename()).toBe('tickets-closed-per-week-by-channel.png')
    const look = await lookAtPng(page, download)
    expect(Math.abs(look.width - box.width * 2)).toBeLessThanOrEqual(4)
    expect(Math.abs(look.height - box.height * 2)).toBeLessThanOrEqual(4)
    // Not blank: on a solid surface (opaque at the corner), with the bars, key and text in it.
    expect(look.corner).toBe(255)
    expect(look.colours).toBeGreaterThan(8)
    await expect(page.getByRole('status').filter({ hasText: 'Downloaded' })).toBeAttached()
  })

  test('download={false} leaves the button out, and a host can keep the picture', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--without-download')
    await expect(page.getByRole('button', { name: 'Download chart as PNG' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Copy chart source' })).toBeVisible()

    await story.open('components-chartblock--host-takes-the-picture')
    let saved = false
    page.on('download', () => (saved = true))
    await page.getByRole('button', { name: 'Download chart as PNG' }).click()
    await expect(page.getByText(/^tickets-closed-per-week\.png, \d+ KB, not saved$/)).toBeVisible()
    expect(saved).toBe(false)
  })

  test('the download button waits while the table or the source shows', async ({ story, page }) => {
    await story.open('components-chartblock--bar-chart')
    const button = page.getByRole('button', { name: 'Download chart as PNG' })
    await expect(button).toBeEnabled()
    await page.getByRole('button', { name: 'Show chart as a table' }).click()
    await expect(button).toBeDisabled()
    await page.getByRole('button', { name: 'Show chart', exact: true }).click()
    await expect(button).toBeEnabled()
  })

  test('while the fence is open it holds a placeholder, not an error', async ({ story, page }) => {
    await story.open('components-chartblock--streaming')
    await expect(page.getByRole('figure')).toContainText('Drawing chart')
    await expect(page.getByRole('figure')).not.toContainText('error')
  })

  test('a ragged row is shown as source, not drawn', async ({ story, page }) => {
    await story.open('components-chartblock--invalid')
    await expect(page.getByRole('figure')).toContainText('This chart has an error')
    await expect(page.getByRole('group')).toHaveCount(0)
  })

  test('a type it cannot draw says so plainly', async ({ story, page }) => {
    await story.open('components-chartblock--unsupported')
    await expect(page.getByRole('figure')).toContainText('This radar chart can’t be drawn here yet')
  })

  test('bars name their chart, and a column its value, by pointer or key', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--bar-chart')
    await expect(page.getByRole('figure')).toContainText('Bar chart')
    const plot = page.getByRole('group', { name: 'Tickets closed per week' })
    await page.locator('[data-column="W4"]').hover()
    await expect(page.locator('[data-tooltip]')).toContainText('131 tickets')
    await plot.focus()
    await page.keyboard.press('End')
    await expect(page.locator('[aria-live][aria-atomic]')).toContainText('146 tickets')
  })

  test('stacked bars carry a key, and each column its series', async ({ story, page }) => {
    await story.open('components-chartblock--stacked-bar-chart')
    await expect(page.getByRole('list')).toHaveText(/Email\s*Chat\s*Phone/)
    await expect(page.locator('[data-column="W1"] [data-segment]')).toHaveCount(3)
    await page.locator('[data-column="W6"]').hover()
    await expect(page.locator('[data-tooltip]')).toContainText('146')
  })

  test('lines carry a key of their dashes, and read out in the unit', async ({ story, page }) => {
    await story.open('components-chartblock--line-chart')
    await expect(page.getByRole('figure')).toContainText('Line chart')
    await expect(page.getByRole('list')).toHaveText(/Median\s*Slowest tenth/)
    const chart = page.getByRole('img', { name: 'Time to first reply' })
    const box = (await chart.boundingBox())!
    await page.mouse.move(box.x + 2, box.y + box.height / 2)
    const readout = page.getByRole('figure').getByRole('status').filter({ hasText: 'Jan' })
    await expect(readout).toContainText('5.2 hours')
    await expect(readout).toContainText('11.8 hours')
  })

  test('a target line is drawn in the theme green, dotted, and named in the key', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--line-chart')
    await expect(page.getByRole('list')).toContainText('Target')
    const target = page.locator('[data-series="Target"]')
    const [stroke, success, dash] = await target.evaluate((el) => [
      getComputedStyle(el).stroke,
      getComputedStyle(document.documentElement).getPropertyValue('--success').trim(),
      el.getAttribute('stroke-dasharray'),
    ])
    const probe = await page.evaluate((c) => {
      const s = document.createElement('span')
      s.style.color = c
      document.body.append(s)
      const rgb = getComputedStyle(s).color
      s.remove()
      return rgb
    }, success)
    expect(stroke).toBe(probe)
    expect(dash).toBeTruthy()
  })

  test('a line over the bars sits over the middle of each, and joins the tooltip', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--bar-and-line-chart')
    await expect(page.getByRole('list')).toHaveText(/Documents\s*Three-week average/)
    const line = page.locator('[data-series="Three-week average"]')
    await expect(line).toBeVisible()
    // The line's first point, against the first column's middle, both on the page.
    const [pointX, columnX] = await line.evaluate((path: SVGPathElement) => {
      const svg = path.ownerSVGElement!.getBoundingClientRect()
      const column = document.querySelector('[data-column="W1"]')!.getBoundingClientRect()
      return [svg.left + path.getPointAtLength(0).x, column.left + column.width / 2]
    })
    expect(Math.abs(pointX - columnX)).toBeLessThan(1)
    await page.locator('[data-column="W4"]').hover()
    await expect(page.locator('[data-tooltip]')).toContainText('410 documents')
    await expect(page.locator('[data-tooltip]')).toContainText('347 documents')
  })

  test('bars on their side are a list, each value written beside its bar', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--horizontal-bar-chart')
    const list = page.getByRole('list', { name: 'Answers by source type' })
    await expect(list.getByRole('listitem')).toHaveCount(5)
    await expect(list.getByRole('listitem').first()).toHaveText(/Policies\s*342/)
  })

  test('a line narrowed by its domain starts its axis there', async ({ story, page }) => {
    await story.open('components-chartblock--percent-line')
    await expect(page.getByText('80%', { exact: true })).toBeVisible()
    await expect(page.getByText('0%', { exact: true })).toHaveCount(0)
  })

  test('more series than it can tell apart is shown as source', async ({ story, page }) => {
    await story.open('components-chartblock--crowded')
    await expect(page.getByRole('figure')).toContainText('more series than it can tell apart')
    await expect(page.getByRole('img')).toHaveCount(0)
  })

  test('stacked areas carry a key, and the read-out their total', async ({ story, page }) => {
    await story.open('components-chartblock--stacked-area-chart')
    await expect(page.getByRole('list')).toHaveText(/Chat\s*Email\s*Phone/)
    const plot = page.getByRole('img', { name: 'Questions answered per day, by channel' })
    const box = (await plot.boundingBox())!
    await page.mouse.move(box.x + 2, box.y + box.height / 2)
    await expect(page.getByRole('status').filter({ hasText: 'Total' })).toContainText(
      '162 questions',
    )
  })

  test('a donut folds its smallest parts into Other, with the total in the middle', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--donut-chart')
    await expect(page.locator('[data-slice]')).toHaveCount(6)
    await expect(page.getByText('1,022', { exact: true })).toBeVisible()
    await expect(page.getByRole('listitem').last()).toHaveText(/Other\s*47/)
  })

  test('a scatter plot names a point and gives both values in their units', async ({
    story,
    page,
  }) => {
    await story.open('components-chartblock--scatter-chart')
    await page.locator('[data-point="Payments"]').hover()
    await expect(page.locator('[data-tooltip]')).toContainText('5.6 h')
    await expect(page.locator('[data-tooltip]')).toContainText('72%')
  })
})

test.describe('With nothing to draw', () => {
  test('keeps its place, its name and says so, in light and dark', async ({ story, page }) => {
    await story.open('components-chartblock--empty')
    const empty = page.getByRole('group', { name: 'Tickets closed per week' })
    await expect(empty).toHaveText('No data to show')
    const height = (await empty.boundingBox())!.height
    expect(height).toBeGreaterThanOrEqual(90)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect(empty).toBeVisible()
  })
})
