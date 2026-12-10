import { expect, test } from '../../../tests/story'

test.describe('ChartKit', () => {
  test('the palette shows ten series colours, each its own, then Other', async ({
    story,
    page,
  }) => {
    await story.open('components-chartkit--palette')
    const slots = page.locator('[data-slot] > span:first-child')
    await expect(slots).toHaveCount(11)
    const colours = await slots.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    )
    expect(new Set(colours).size).toBe(11)
    expect(colours.every((c) => c !== 'rgba(0, 0, 0, 0)')).toBe(true)
  })

  test('the palette has its own dark steps', async ({ story, page }) => {
    await story.open('components-chartkit--palette')
    const first = page.locator('[data-slot="1"] > span:first-child')
    const light = await first.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.evaluate(() => document.documentElement.classList.replace('light', 'dark'))
    await expect
      .poll(() => first.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(light)
  })

  test('an empty chart says so, under its name', async ({ story, page }) => {
    await story.open('components-chartkit--empty')
    await expect(page.getByRole('group', { name: 'Tickets by channel' })).toHaveText(
      'No data to show',
    )
  })
})

test.describe('Filling a dashboard', () => {
  test('each chart fills its tile, and follows the tiles as they grow', async ({ story, page }) => {
    await story.open('components-chartkit--fill')
    const tiles = page.locator('[data-tile]')
    await expect(tiles).toHaveCount(4)
    // A chart's box: what its tile leaves after the padding and the title.
    const room = () =>
      tiles.evaluateAll((els) =>
        els.map((tile) => {
          const chart = tile.querySelector('[data-chart]')!.getBoundingClientRect()
          const body = tile.querySelector('h3')!.nextElementSibling!.getBoundingClientRect()
          return { chart: Math.round(chart.height), body: Math.round(body.height) }
        }),
      )
    for (const { chart, body } of await room())
      expect(Math.abs(chart - body)).toBeLessThanOrEqual(1)
    const before = await room()
    const column = page.locator(
      '[data-tile="Questions per day by outcome"] [data-column="Nov 13"] > div',
    )
    const tall = (await column.boundingBox())!.height

    await page.getByRole('slider', { name: 'Tile height' }).fill('420')
    await expect.poll(async () => (await room())[0].chart).toBe(before[0].chart + 140)
    for (const [k, { chart, body }] of (await room()).entries()) {
      expect(Math.abs(chart - body)).toBeLessThanOrEqual(1)
      expect(chart).toBeGreaterThan(before[k].chart)
    }
    // The columns are drawn to the taller plot, not stretched.
    await expect.poll(async () => (await column.boundingBox())!.height).toBeGreaterThan(tall + 100)
  })

  test('a narrow tile puts the pie’s key under it', async ({ story, page }) => {
    await story.open('components-chartkit--fill')
    const pie = page.locator('[data-chart="pie"]')
    await page.getByRole('slider', { name: 'Dashboard width' }).fill('320')
    await expect.poll(() => pie.evaluate((el) => getComputedStyle(el).flexDirection)).toBe('column')
    const tile = (await page.locator('[data-tile="Tickets by channel"]').boundingBox())!
    expect((await pie.boundingBox())!.width).toBeLessThanOrEqual(tile.width)
  })
})

test.describe('Axis labels', () => {
  test('stay inside their frame, clear of the plot and of each other, at any width', async ({
    story,
    page,
  }) => {
    await story.open('components-chartkit--wide-axis-labels')
    const frames = page.locator('[data-frame]')
    await expect(frames).toHaveCount(12)
    const report = await frames.evaluateAll((els) =>
      els.map((el) => {
        const frame = el as HTMLElement
        const at = frame.getBoundingClientRect()
        // What the frame shows: inside its border, where `overflow: hidden` clips.
        const clip = {
          left: at.left + frame.clientLeft,
          top: at.top + frame.clientTop,
          right: at.left + frame.clientLeft + frame.clientWidth,
          bottom: at.top + frame.clientTop + frame.clientHeight,
        }
        // Each axis label as drawn: its text, not the box it sits in. The probes that
        // measure the labels are out of sight, and the key and tooltips are not axes.
        const labels: { text: string; r: DOMRect }[] = []
        const walker = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.textContent?.trim()
          const parent = node.parentElement
          if (!text || !parent?.closest('[aria-hidden="true"], [data-axis-title]')) continue
          if (parent.closest('.invisible, [data-tooltip], [role="status"], [data-scale]')) continue
          const range = document.createRange()
          range.selectNodeContents(node)
          labels.push({ text, r: range.getBoundingClientRect() })
        }
        const plotEl =
          frame.querySelector('[aria-roledescription="chart"]') ??
          frame.querySelector('svg')?.parentElement
        const plot = plotEl?.getBoundingClientRect()
        const faults: string[] = []
        for (const { text, r } of labels) {
          if (r.left < clip.left - 0.5 || r.right > clip.right + 0.5)
            faults.push(`"${text}" is cut off at a side`)
          if (r.top < clip.top - 0.5 || r.bottom > clip.bottom + 0.5)
            faults.push(`"${text}" is cut off at the top or foot`)
          // A y label ends left of the plot, with the gap the chart keeps (6px; 4 allows for rounding).
          const middle = (r.top + r.bottom) / 2
          if (
            plot &&
            r.left < plot.left &&
            middle > plot.top - 8 &&
            middle < plot.bottom + 8 &&
            r.right > plot.left - 4
          )
            faults.push(`"${text}" runs into the plot`)
        }
        for (const [i, a] of labels.entries())
          for (const b of labels.slice(i + 1)) {
            const across = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
            const down = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
            if (across > 0.5 && down > 0.5) faults.push(`"${a.text}" overlaps "${b.text}"`)
          }
        return { name: frame.dataset.frame, labels: labels.length, faults }
      }),
    )
    // Every frame drew its axes, so a pass is not for want of labels to measure.
    for (const { name, labels } of report)
      expect(labels, `${name} drew its labels`).toBeGreaterThan(4)
    expect(
      report.flatMap(({ name, faults }) => faults.map((fault) => `${name}: ${fault}`)),
    ).toEqual([])
  })
})
