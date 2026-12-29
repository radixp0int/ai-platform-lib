import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { elementToPng } from '../../lib/elementToPng'
import { saveBlob } from '../../lib/saveBlob'
import { UiSizeProvider } from '../../lib/uiSize'
import { ChartBlock } from './chart-block'
import { describeChart, parseChart } from './spec'

// A picture needs a browser to be drawn in; what is tested here is what the block does with one.
vi.mock('../../lib/elementToPng', () => ({ elementToPng: vi.fn() }))
vi.mock('../../lib/saveBlob', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/saveBlob')>()),
  saveBlob: vi.fn(),
}))

const SPEC = {
  type: 'heatmap',
  title: 'Tickets by hour',
  rows: ['Mon', 'Tue'],
  columns: ['08:00', '10:00'],
  values: [
    [4, 10],
    [null, 6],
  ],
  unit: 'tickets',
}
const SOURCE = JSON.stringify(SPEC, null, 2)
const withSpec = (change: Record<string, unknown>) => JSON.stringify({ ...SPEC, ...change })

/** The chart's drawing, inside the plot the keys and the pointer work on. */
const drawing = (name?: string) =>
  screen.getByRole('group', name ? { name } : undefined).querySelector('svg')!

/** The read-out as drawn. What the keys say aloud is a copy of it. */
const readout = () => document.querySelector<HTMLElement>('[data-tooltip]')!

describe('parseChart', () => {
  it('reads a heatmap', () => {
    const parsed = parseChart(SOURCE)
    expect(parsed).toEqual({ ok: true, spec: { ...SPEC, domain: undefined } })
  })

  it('keeps a domain that runs low to high', () => {
    expect(parseChart(withSpec({ domain: [0, 100] }))).toMatchObject({
      ok: true,
      spec: { domain: [0, 100] },
    })
    expect(parseChart(withSpec({ domain: [100, 0] }))).toEqual({ ok: false, reason: 'shape' })
    expect(parseChart(withSpec({ domain: [0] }))).toEqual({ ok: false, reason: 'shape' })
  })

  it('refuses what is not JSON', () => {
    expect(parseChart('{"type": "heatmap",')).toEqual({ ok: false, reason: 'syntax' })
  })

  it('refuses JSON with no type', () => {
    expect(parseChart('[1, 2]')).toEqual({ ok: false, reason: 'shape' })
    expect(parseChart('{"rows": []}')).toEqual({ ok: false, reason: 'shape' })
  })

  it('names a type it cannot draw as unsupported', () => {
    expect(parseChart('{"type": "radar"}')).toEqual({ ok: false, reason: 'unsupported' })
  })

  it.each([
    ['a row short of the columns', { values: [[4], [null, 6]] }],
    ['fewer rows of values than rows', { values: [[4, 10]] }],
    [
      'a value that is not a number',
      {
        values: [
          [4, '10'],
          [null, 6],
        ],
      },
    ],
    ['a row label that is not text', { rows: ['Mon', 2] }],
    ['values that are not a list', { values: 'many' }],
    ['a title that is not text', { title: 7 }],
    ['a unit that is not text', { unit: ['tickets'] }],
  ])('refuses %s, rather than draw a misleading chart', (_, change) => {
    expect(parseChart(withSpec(change))).toEqual({ ok: false, reason: 'shape' })
  })
})

const BARS = {
  type: 'column',
  title: 'Closed per week',
  labels: ['W1', 'W2', 'W3'],
  values: [92, 1108, 87],
  unit: 'tickets',
}
const STACK = {
  type: 'column',
  title: 'Closed by channel',
  labels: ['W1', 'W2'],
  series: [
    { name: 'Email', values: [48, 55] },
    { name: 'Chat', values: [30, 36] },
  ],
}
const LINES = {
  type: 'line',
  title: 'First reply',
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { name: 'Median', values: [5.2, 4.6, 4.1] },
    { name: 'Slowest tenth', values: [11.8, 10.9, 9.6] },
  ],
  unit: 'hours',
}
const json = (spec: object, change: Record<string, unknown> = {}) =>
  JSON.stringify({ ...spec, ...change })
const series = (n: number) =>
  Array.from({ length: n }, (_, k) => ({ name: `S${k}`, values: [1, 2, 3] }))

describe('parseChart bars and lines', () => {
  it('reads one series of bars from values, named after the title', () => {
    expect(parseChart(json(BARS))).toEqual({
      ok: true,
      spec: {
        type: 'column',
        title: 'Closed per week',
        labels: ['W1', 'W2', 'W3'],
        series: [{ name: 'Closed per week', values: [92, 1108, 87] }],
        unit: 'tickets',
      },
    })
  })

  it('reads "bar" as bars, and names an untitled series plainly', () => {
    expect(parseChart(json(BARS, { type: 'bar', title: undefined }))).toMatchObject({
      ok: true,
      spec: { type: 'column', series: [{ name: 'Value' }] },
    })
  })

  it('reads stacked bars and lines from series', () => {
    expect(parseChart(json(STACK))).toMatchObject({ ok: true, spec: { series: STACK.series } })
    expect(parseChart(json(LINES))).toMatchObject({
      ok: true,
      spec: { type: 'line', series: LINES.series },
    })
  })

  it('keeps a line domain every value fits in', () => {
    expect(parseChart(json(LINES, { domain: [0, 12] }))).toMatchObject({
      ok: true,
      spec: { domain: [0, 12] },
    })
  })

  it.each([
    ['a series short of the labels', BARS, { values: [1, 2] }],
    ['a value that is not a number', BARS, { values: [1, '2', 3] }],
    ['neither values nor series', BARS, { values: undefined }],
    ['a series with no name', STACK, { series: [{ values: [1, 2] }] }],
    ['two series of one name', STACK, { series: [STACK.series[0], STACK.series[0]] }],
    ['a bar below zero', BARS, { values: [92, -4, 87] }],
    ['a line of one point', LINES, { labels: ['Jan'], series: [{ name: 'M', values: [1] }] }],
    ['a line outside its domain', LINES, { domain: [0, 10] }],
    ['a domain that runs high to low', LINES, { domain: [12, 0] }],
    ['a unit that is not text', LINES, { unit: 3 }],
  ])('refuses %s', (_, spec, change) => {
    expect(parseChart(json(spec, change))).toEqual({ ok: false, reason: 'shape' })
  })

  it('keeps a line colour of green or red, and draws any other in the accent', () => {
    const lines = (color: unknown) =>
      parseChart(json(LINES, { series: [{ ...LINES.series[0], color }, LINES.series[1]] }))
    expect(lines('green')).toMatchObject({ ok: true, spec: { series: [{ color: 'green' }, {}] } })
    expect(lines('red')).toMatchObject({ ok: true, spec: { series: [{ color: 'red' }, {}] } })
    for (const other of ['#f00', 'url(https://example.com/x)', 3]) {
      const parsed = lines(other)
      expect(parsed.ok && parsed.spec.type === 'line' && parsed.spec.series[0]).not.toHaveProperty(
        'color',
      )
    }
  })

  it('leaves a colour off bars, which stack in shades of the accent', () => {
    const parsed = parseChart(
      json(STACK, { series: [{ ...STACK.series[0], color: 'red' }, STACK.series[1]] }),
    )
    expect(parsed.ok && parsed.spec.type === 'column' && parsed.spec.series[0]).toEqual(
      STACK.series[0],
    )
  })

  it('reads a line over the bars, and a name for one series', () => {
    const line = { name: 'Average', values: [90, 600, 300], color: 'green' }
    expect(parseChart(json(BARS, { name: 'Closed', line }))).toMatchObject({
      ok: true,
      spec: { series: [{ name: 'Closed' }], line },
    })
    expect(parseChart(json(STACK, { line: { name: 'Average', values: [80, 90] } }))).toMatchObject({
      ok: true,
      spec: { line: { name: 'Average' } },
    })
  })

  it('reads bars on their side', () => {
    expect(parseChart(json(BARS, { horizontal: true }))).toMatchObject({
      ok: true,
      spec: { type: 'column', horizontal: true },
    })
    const flat = parseChart(json(BARS, { horizontal: false }))
    expect(flat.ok && flat.spec).not.toHaveProperty('horizontal')
  })

  it.each([
    ['a line short of the labels', BARS, { line: { name: 'Avg', values: [1, 2] } }],
    ['a line below zero', BARS, { line: { name: 'Avg', values: [1, -2, 3] } }],
    ['a line with no name', BARS, { line: { values: [1, 2, 3] } }],
    ['a line named like a series', STACK, { line: { name: 'Email', values: [1, 2] } }],
    ['a line that is not an object', BARS, { line: [1, 2, 3] }],
    ['a name that is not text', BARS, { name: 4 }],
    ['horizontal that is not true or false', BARS, { horizontal: 'yes' }],
    ['stacked bars on their side', STACK, { horizontal: true }],
    [
      'bars on their side with a line',
      BARS,
      { horizontal: true, line: { name: 'Avg', values: [1, 2, 3] } },
    ],
    ['bars on their side with a label twice', BARS, { horizontal: true, labels: ['A', 'B', 'A'] }],
  ])('refuses %s', (_, spec, change) => {
    expect(parseChart(json(spec, change))).toEqual({ ok: false, reason: 'shape' })
  })

  it('refuses more series than it can tell apart, as crowded: three lines, six layers of bars', () => {
    expect(parseChart(json(LINES, { series: series(3) }))).toMatchObject({ ok: true })
    expect(parseChart(json(LINES, { series: series(4) }))).toEqual({ ok: false, reason: 'crowded' })
    const stack = { labels: ['a', 'b', 'c'] }
    expect(parseChart(json(STACK, { ...stack, series: series(6) }))).toMatchObject({ ok: true })
    expect(parseChart(json(STACK, { ...stack, series: series(7) }))).toEqual({
      ok: false,
      reason: 'crowded',
    })
  })

  it('reads no labels, or no series, as a chart with nothing to draw', () => {
    for (const [spec, change] of [
      [BARS, { labels: [], values: [] }],
      [STACK, { series: [] }],
      [LINES, { labels: [], series: [] }],
    ] as const) {
      expect(parseChart(json(spec, change))).toMatchObject({ ok: true, spec: { labels: [] } })
    }
    expect(parseChart(withSpec({ rows: [], values: [] }))).toMatchObject({ ok: true })
    expect(parseChart(withSpec({ columns: [], values: [[], []] }))).toMatchObject({ ok: true })
  })
})

describe('describeChart', () => {
  it('names the kind from source still arriving', () => {
    expect(describeChart('{\n  "type": "heatmap",\n  "rows": [')).toBe('Heatmap')
    expect(describeChart('{"type": "pie"}')).toBe('Pie chart')
    expect(describeChart('{"type": "column"}')).toBe('Bar chart')
    expect(describeChart('{"type": "line"}')).toBe('Line chart')
    expect(describeChart('{"type": "area"}')).toBe('Area chart')
    expect(describeChart('{"type": "donut"}')).toBe('Donut chart')
    expect(describeChart('{"type": "scatter"}')).toBe('Scatter plot')
    expect(describeChart('{"type": "radar"}')).toBe('Radar chart')
    expect(describeChart('{"type": "sunburst"}')).toBe('Chart')
    expect(describeChart('{')).toBe('Chart')
  })
})

describe('ChartBlock', () => {
  it('draws a heatmap under its title, in a figure named for its kind', () => {
    render(<ChartBlock code={SOURCE} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Heatmap')
    expect(screen.getByText('Tickets by hour', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Tickets by hour' })).toBeInTheDocument()
  })

  it('centres the title over the chart unless told otherwise', () => {
    const { rerender } = render(<ChartBlock code={SOURCE} />)
    const title = () => screen.getByText('Tickets by hour', { selector: 'p' })
    expect(title()).toHaveClass('text-center')
    rerender(<ChartBlock code={SOURCE} titleAlign="start" />)
    expect(title()).toHaveClass('text-start')
    expect(title()).not.toHaveClass('text-center')
    rerender(<ChartBlock code={SOURCE} titleAlign="end" />)
    expect(title()).toHaveClass('text-end')
  })

  it('names the chart by its kind when it has no title', () => {
    render(<ChartBlock code={withSpec({ title: undefined })} />)
    expect(screen.getByRole('group', { name: 'Heatmap' })).toBeInTheDocument()
  })

  it('holds a placeholder while the fence is open, even for source that would draw', () => {
    render(<ChartBlock code={SOURCE} streaming />)
    expect(screen.getByRole('figure')).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('figure')).toHaveTextContent('Drawing chart…')
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('shows the numbers as a table, then the chart again', async () => {
    render(<ChartBlock code={SOURCE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'Tickets by hour' })
    expect(screen.getByRole('columnheader', { name: '10:00' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Tue' })).toBeInTheDocument()
    expect(table).toHaveTextContent('No data')
    expect(table).toHaveTextContent('tickets')
    await userEvent.click(screen.getByRole('button', { name: 'Show chart' }))
    expect(screen.getByRole('group', { name: 'Tickets by hour' })).toBeInTheDocument()
  })

  it('shows the source as written, then the chart again', async () => {
    render(<ChartBlock code={SOURCE} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart source' }))
    expect(screen.getByText(/"type": "heatmap"/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show chart' }))
    expect(screen.queryByText(/"type": "heatmap"/)).toBeNull()
  })

  it('offers the chart as a PNG, named for its title, beside copy', () => {
    render(<ChartBlock code={SOURCE} />)
    const names = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    expect(names).toEqual([
      'Show chart as a table',
      'Show chart source',
      'Download chart as PNG',
      'Copy chart source',
    ])
  })

  it('takes the download button’s words from the host', () => {
    render(
      <ChartBlock
        code={SOURCE}
        labels={{ download: 'Save as image', downloaded: 'Saved', downloadFailed: 'Not saved' }}
      />,
    )
    expect(screen.getByRole('button', { name: 'Save as image' })).toBeInTheDocument()
  })

  describe('download controls', () => {
    const png = new Blob(['png'], { type: 'image/png' })
    const button = () => screen.getByRole('button', { name: 'Download chart as PNG' })
    beforeEach(() => {
      vi.mocked(elementToPng).mockReset().mockResolvedValue(png)
      vi.mocked(saveBlob).mockReset()
    })

    it('leaves the button out when told to', () => {
      render(<ChartBlock code={SOURCE} download={false} />)
      expect(screen.queryByRole('button', { name: 'Download chart as PNG' })).toBeNull()
      expect(screen.getByRole('button', { name: 'Copy chart source' })).toBeInTheDocument()
    })

    it('names the file for the title, or as the host says', async () => {
      const { unmount } = render(<ChartBlock code={SOURCE} />)
      await userEvent.click(button())
      await waitFor(() => expect(saveBlob).toHaveBeenCalledWith('tickets-by-hour.png', png))
      unmount()
      render(<ChartBlock code={SOURCE} download="Weekly report" />)
      await userEvent.click(button())
      await waitFor(() => expect(saveBlob).toHaveBeenCalledWith('weekly-report.png', png))
    })

    it('tells the host about the picture, and lets it keep the file', async () => {
      const onDownload = vi.fn(() => false as const)
      render(<ChartBlock code={SOURCE} onDownload={onDownload} />)
      await userEvent.click(button())
      await waitFor(() => expect(onDownload).toHaveBeenCalled())
      expect(onDownload).toHaveBeenCalledWith(
        png,
        expect.objectContaining({ name: 'Tickets by hour', fileName: 'tickets-by-hour.png' }),
      )
      expect(saveBlob).not.toHaveBeenCalled()
    })

    it('tells the host when the picture fails, and takes its scale, colour and exclusions', async () => {
      const failure = new Error('no')
      vi.mocked(elementToPng).mockRejectedValue(failure)
      const onDownloadError = vi.fn()
      const downloadExclude = () => false
      render(
        <ChartBlock
          code={SOURCE}
          onDownloadError={onDownloadError}
          downloadScale={1}
          downloadBackground="#fff"
          downloadExclude={downloadExclude}
        />,
      )
      await userEvent.click(button())
      await waitFor(() => expect(onDownloadError).toHaveBeenCalledWith(failure))
      const [, options] = vi.mocked(elementToPng).mock.calls[0]
      expect(options?.scale).toBe(1)
      expect(options?.background).toBe('#fff')
    })
  })

  it('offers no download for source it cannot draw, or while the fence is open', () => {
    const { rerender } = render(<ChartBlock code={'{"type": "heatmap", oops}'} />)
    expect(screen.queryByRole('button', { name: 'Download chart as PNG' })).toBeNull()
    rerender(<ChartBlock code={SOURCE} streaming />)
    expect(screen.queryByRole('button', { name: 'Download chart as PNG' })).toBeNull()
  })

  it('shows source it cannot read with one plain sentence', () => {
    render(<ChartBlock code={'{"type": "heatmap", oops}'} />)
    expect(screen.getByText('This chart has an error, so here is its source.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy chart source' })).toBeInTheDocument()
  })

  it('says plainly that a kind it knows cannot be drawn here yet', () => {
    render(<ChartBlock code={'{"type": "radar", "values": [1, 2]}'} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Radar chart')
    expect(
      screen.getByText('This radar chart can’t be drawn here yet, so here is its source.'),
    ).toBeInTheDocument()
  })

  it('takes its own caption and words', () => {
    render(
      <ChartBlock
        code={SOURCE}
        label="Load"
        labels={{ table: 'Numbers', showTable: 'As numbers' }}
      />,
    )
    expect(screen.getByRole('figure')).toHaveTextContent('Load')
    expect(screen.getByRole('button', { name: 'As numbers' })).toHaveTextContent('Numbers')
  })

  it('writes the source and the table smaller in the compact size', async () => {
    render(
      <UiSizeProvider value="compact">
        <ChartBlock code={SOURCE} />
      </UiSizeProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    expect(screen.getByRole('table').className).toContain('text-ui-sm')
    await userEvent.click(screen.getByRole('button', { name: 'Show chart source' }))
    expect(screen.getByText(/"type": "heatmap"/).closest('pre')!.className).toContain('text-xs')
  })
})

describe('ChartBlock bars and lines', () => {
  it('draws one series of bars on a tidy axis, its tooltip with the unit', async () => {
    render(<ChartBlock code={json(BARS)} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Bar chart')
    expect(screen.getByRole('group', { name: 'Closed per week' })).toBeInTheDocument()
    for (const tick of ['0', '500', '1K', '1.5K'])
      expect(screen.getByText(tick)).toBeInTheDocument()
    await userEvent.hover(document.querySelector('[data-column="W2"]')!)
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(/W2\s*1.108 tickets/)
  })

  it('labels an axis of small values with the values, not a row of zeros', () => {
    render(
      <ChartBlock
        code={json({ ...BARS, series: [{ name: 'Rate', values: [0.002, 0.004, 0.001] }] })}
      />,
    )
    for (const tick of ['0', '0.001', '0.002', '0.003', '0.004'])
      expect(screen.getByText(tick)).toBeInTheDocument()
  })

  it('labels a scatter plot’s years as years', () => {
    render(
      <ChartBlock
        code={json({
          type: 'scatter',
          series: [
            {
              name: 'Releases',
              points: [
                { x: 2019, y: 1 },
                { x: 2022, y: 2 },
                { x: 2025, y: 3 },
              ],
            },
          ],
        })}
      />,
    )
    for (const tick of ['2018', '2020', '2022', '2024', '2026'])
      expect(screen.getByText(tick, { selector: '[style]' })).toBeInTheDocument()
  })

  it('stacks several series, each in the next series colour, with a key', () => {
    render(<ChartBlock code={json(STACK)} />)
    expect(screen.getByRole('list')).toHaveTextContent('EmailChat')
    const colours = [
      ...document.querySelectorAll<HTMLElement>('[data-column="W1"] [data-segment]'),
    ].map((s) => s.style.background)
    expect(colours).toEqual(['var(--color-series-1)', 'var(--color-series-2)'])
  })

  it('adds a total to a stacked table', async () => {
    render(<ChartBlock code={json(STACK)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'Closed by channel' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['', 'Email', 'Chat', 'Total'])
    expect(within(table).getByRole('row', { name: /W2/ })).toHaveTextContent('W2553691')
  })

  it('draws lines with a key of their dashes, the read-out in the unit', () => {
    render(<ChartBlock code={json(LINES)} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Line chart')
    expect(screen.getByRole('list')).toHaveTextContent('MedianSlowest tenth')
    const svg = drawing('First reply')
    expect(svg.querySelectorAll('[data-series]')).toHaveLength(2)
    // From zero, since every value is above it, to a tidy top past the highest.
    for (const tick of ['0', '5', '10', '15']) expect(screen.getByText(tick)).toBeInTheDocument()
    const plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 0 })
    expect(within(readout()).getByText('11.8 hours')).toBeInTheDocument()
  })

  it('draws a green line in the success colour, its key too', () => {
    render(
      <ChartBlock
        code={json(LINES, {
          series: [...LINES.series, { name: 'Target', values: [4, 4, 4], color: 'green' }],
        })}
      />,
    )
    const svg = drawing('First reply')
    expect(svg.querySelector('[data-series="Target"]')).toHaveAttribute(
      'stroke',
      'var(--color-success)',
    )
    expect(svg.querySelector('[data-series="Median"]')).toHaveAttribute('stroke', 'currentColor')
    const keys = [...screen.getByRole('list').querySelectorAll('svg')].map((k) => k.style.color)
    expect(keys).toEqual(['', '', 'var(--color-success)'])
  })

  it('narrows a line axis to its domain, and writes a percent against the number', () => {
    render(
      <ChartBlock
        code={json(LINES, {
          series: undefined,
          values: [86.5, 91.8, 94],
          unit: '%',
          domain: [80, 100],
        })}
      />,
    )
    expect(screen.queryByRole('list')).toBeNull()
    for (const tick of ['80%', '90%', '100%']) expect(screen.getByText(tick)).toBeInTheDocument()
    expect(screen.queryByText('0%')).toBeNull()
  })

  it('reads a line table a row a label, a column a series', async () => {
    render(<ChartBlock code={json(LINES)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'First reply' })
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((h) => h.textContent),
    ).toEqual(['Jan', 'Feb', 'Mar'])
    expect(within(table).getAllByRole('columnheader')[0]).toHaveTextContent('hours')
  })

  it('says plainly when there are more series than it can tell apart', () => {
    render(<ChartBlock code={json(LINES, { series: series(4) })} />)
    expect(
      screen.getByText('This chart has more series than it can tell apart, so here is its source.'),
    ).toBeInTheDocument()
  })

  it('draws bars on their side as a list, each value beside its bar', () => {
    render(<ChartBlock code={json(BARS, { horizontal: true })} />)
    const list = screen.getByRole('list', { name: 'Closed per week' })
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((i) => i.textContent),
    ).toEqual(['W192', expect.stringMatching(/^W21.108$/), 'W387'])
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('writes a percent against the number, beside bars on their side', () => {
    render(<ChartBlock code={json(BARS, { horizontal: true, unit: '%', values: [92, 18, 87] })} />)
    const items = within(screen.getByRole('list', { name: 'Closed per week' })).getAllByRole(
      'listitem',
    )
    expect(items.map((i) => i.textContent)).toEqual(['W192%', 'W218%', 'W387%'])
  })

  it('draws a line that means a status in the theme’s colour for it', () => {
    // The line is drawn over a measured plot, which jsdom does not lay out.
    const measure = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        const width = this.getAttribute('role') === 'group' ? 500 : 0
        return { width, height: 0, top: 0, left: 0, right: width, bottom: 0 } as DOMRect
      })
    render(
      <ChartBlock
        code={json(BARS, { line: { name: 'Target', values: [90, 600, 300], color: 'green' } })}
      />,
    )
    expect(document.querySelector('[data-series="Target"]')).toHaveAttribute(
      'stroke',
      'var(--color-success)',
    )
    measure.mockRestore()
  })

  it('draws a line over the bars, named in the key, with both in the tooltip', async () => {
    render(
      <ChartBlock
        code={json(BARS, { name: 'Closed', line: { name: 'Average', values: [90, 600, 300] } })}
      />,
    )
    expect(screen.getByRole('list')).toHaveTextContent('ClosedAverage')
    await userEvent.hover(document.querySelector('[data-column="W2"]')!)
    const tip = document.querySelector('[data-tooltip]')!
    expect(tip).toHaveTextContent(/Closed\s*1.108 tickets/)
    expect(tip).toHaveTextContent(/Average\s*600 tickets/)
  })

  it('adds the line to the table, after the bars', async () => {
    render(<ChartBlock code={json(STACK, { line: { name: 'Average', values: [80, 90] } })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'Closed by channel' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['', 'Email', 'Chat', 'Total', 'Average'])
  })
})

const AREA = {
  type: 'area',
  title: 'Answered per day',
  labels: ['Mon', 'Tue', 'Wed'],
  values: [4, 6, 5],
  unit: 'questions',
}
const PIE = {
  type: 'pie',
  title: 'By channel',
  labels: ['Email', 'Chat', 'Phone'],
  values: [46, 31, 23],
  unit: 'tickets',
}
const SCATTER = {
  type: 'scatter',
  title: 'Satisfaction against first reply',
  x: { title: 'First reply', unit: 'h' },
  y: { title: 'Satisfaction', unit: '%' },
  points: [
    { label: 'Billing', x: 1.2, y: 94 },
    { label: 'Claims', x: 3.8, y: 81 },
  ],
}

describe('parseChart areas, pies and scatter plots', () => {
  it('reads one area from values, and areas that stack from series, with no colour', () => {
    expect(parseChart(json(AREA))).toEqual({
      ok: true,
      spec: {
        ...AREA,
        values: undefined,
        series: [{ name: 'Answered per day', values: [4, 6, 5] }],
      },
    })
    const stacked = parseChart(
      json(AREA, {
        values: undefined,
        series: [
          { name: 'Chat', values: [1, 2, 3], color: 'green' },
          { name: 'Email', values: [3, 2, 1] },
        ],
      }),
    )
    expect(stacked.ok && stacked.spec.type === 'area' && stacked.spec.series[0]).toEqual({
      name: 'Chat',
      values: [1, 2, 3],
    })
  })

  it.each([
    ['a value below zero', { values: [4, -1, 5] }],
    ['one label', { labels: ['Mon'], values: [4] }],
  ])('refuses areas with %s', (_, change) => {
    expect(parseChart(json(AREA, change))).toEqual({ ok: false, reason: 'shape' })
  })

  it('refuses more than six areas as crowded', () => {
    expect(parseChart(json(AREA, { values: undefined, series: series(6) }))).toMatchObject({
      ok: true,
    })
    expect(parseChart(json(AREA, { values: undefined, series: series(7) }))).toEqual({
      ok: false,
      reason: 'crowded',
    })
  })

  it('reads a pie, a donut by type or by flag, and names its one series', () => {
    const pie = parseChart(json(PIE))
    expect(pie).toEqual({
      ok: true,
      spec: {
        type: 'pie',
        title: 'By channel',
        labels: ['Email', 'Chat', 'Phone'],
        series: [{ name: 'By channel', values: [46, 31, 23] }],
        unit: 'tickets',
        donut: false,
      },
    })
    const donut = parseChart(json(PIE, { type: 'donut' }))
    expect(donut.ok && donut.spec.type === 'pie' && donut.spec.donut).toBe(true)
    const flagged = parseChart(json(PIE, { donut: true }))
    expect(flagged.ok && flagged.spec.type === 'pie' && flagged.spec.donut).toBe(true)
  })

  it.each([
    ['a part below zero', { values: [46, -1, 23] }],
    ['a label twice', { labels: ['Email', 'Email', 'Phone'] }],
    ['two series', { values: undefined, series: series(2) }],
    ['a donut flag that is not true or false', { donut: 'yes' }],
    ['too few values', { values: [46, 31] }],
  ])('refuses a pie with %s', (_, change) => {
    expect(parseChart(json(PIE, change))).toEqual({ ok: false, reason: 'shape' })
  })

  it('reads a scatter plot from points, named after the title, with its axes', () => {
    expect(parseChart(json(SCATTER))).toEqual({
      ok: true,
      spec: {
        type: 'scatter',
        title: SCATTER.title,
        series: [{ name: SCATTER.title, points: SCATTER.points }],
        x: SCATTER.x,
        y: SCATTER.y,
      },
    })
  })

  it('reads a scatter plot from series, with no axes, and drops a point’s other fields', () => {
    const read = parseChart(
      JSON.stringify({
        type: 'scatter',
        series: [
          { name: 'A', points: [{ x: 1, y: 2, size: 9 }] },
          { name: 'B', points: [{ x: 3, y: 4 }] },
        ],
      }),
    )
    expect(read).toEqual({
      ok: true,
      spec: {
        type: 'scatter',
        series: [
          { name: 'A', points: [{ x: 1, y: 2 }] },
          { name: 'B', points: [{ x: 3, y: 4 }] },
        ],
      },
    })
    expect(
      parseChart(JSON.stringify({ type: 'scatter', name: 'Teams', points: [{ x: 1, y: 2 }] })),
    ).toMatchObject({ ok: true, spec: { series: [{ name: 'Teams' }] } })
    expect(parseChart(JSON.stringify({ type: 'scatter', points: [{ x: 1, y: 2 }] }))).toMatchObject(
      { ok: true, spec: { series: [{ name: 'Value' }] } },
    )
  })

  it.each([
    ['a point missing a number', { points: [{ x: 1 }] }],
    ['a label that is not text', { points: [{ x: 1, y: 2, label: 3 }] }],
    ['an axis that is not an object', { x: 'hours' }],
    ['an axis title that is not text', { y: { title: 5 } }],
    ['an axis unit that is not text', { y: { unit: 5 } }],
    ['a title that is not text', { title: 5 }],
    ['a name that is not text', { name: 5 }],
    ['series that are not a list', { points: undefined, series: {} }],
    ['a series with no name', { points: undefined, series: [{ points: [{ x: 1, y: 2 }] }] }],
    [
      'a name twice',
      {
        points: undefined,
        series: [
          { name: 'A', points: [{ x: 1, y: 2 }] },
          { name: 'A', points: [{ x: 3, y: 4 }] },
        ],
      },
    ],
  ])('refuses a scatter plot with %s', (_, change) => {
    expect(parseChart(json(SCATTER, change))).toEqual({ ok: false, reason: 'shape' })
  })

  it('refuses more than three series of points as crowded', () => {
    const four = ['A', 'B', 'C', 'D'].map((name) => ({ name, points: [{ x: 1, y: 1 }] }))
    expect(parseChart(json(SCATTER, { points: undefined, series: four }))).toEqual({
      ok: false,
      reason: 'crowded',
    })
  })
})

describe('ChartBlock areas, pies and scatter plots', () => {
  it('draws one area as a line shaded under, from zero, its read-out in the unit', () => {
    render(<ChartBlock code={json(AREA)} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Area chart')
    const svg = drawing('Answered per day')
    expect(svg.querySelector('[fill-opacity]')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
    const plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 300 })
    expect(readout()).toHaveTextContent(/Tue\s*Answered per day\s*6 questions/)
  })

  it('stacks several areas in the series colours, keyed, with a total read-out and table column', async () => {
    render(
      <ChartBlock
        code={json(AREA, {
          values: undefined,
          series: [
            { name: 'Chat', values: [1, 2, 3] },
            { name: 'Email', values: [3, 2, 1] },
          ],
        })}
        labels={{ total: 'All' }}
      />,
    )
    expect(screen.getByRole('list')).toHaveTextContent('ChatEmail')
    const svg = drawing('Answered per day')
    expect(svg.querySelector('[data-series="Chat"]')).toHaveAttribute(
      'fill',
      'var(--color-series-1)',
    )
    expect(svg.querySelector('[data-series="Email"]')).toHaveAttribute(
      'fill',
      'var(--color-series-2)',
    )
    const plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 0 })
    expect(readout()).toHaveTextContent(
      /Mon\s*Email\s*3 questions\s*Chat\s*1 questions\s*All\s*4 questions/,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['questions', 'Chat', 'Email', 'All'])
  })

  it('draws a pie with a key of amounts and shares, and its parts as a table', async () => {
    render(<ChartBlock code={json(PIE)} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Pie chart')
    expect(screen.getByRole('group', { name: 'By channel' })).toBeInTheDocument()
    expect(screen.getByRole('list')).toHaveTextContent('Email4646%Chat3131%Phone2323%')
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'By channel' })
    expect(within(table).getByRole('row', { name: /Chat/ })).toHaveTextContent('Chat31')
  })

  it('draws a donut with its total, folding parts past six into Other, in its own words', () => {
    const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
    render(
      <ChartBlock
        code={json(PIE, { type: 'donut', labels, values: [7, 6, 5, 4, 3, 2, 1] })}
        labels={{ other: 'The rest', total: 'All' }}
      />,
    )
    expect(screen.getByRole('figure')).toHaveTextContent('Donut chart')
    expect(screen.getByText('28')).toBeInTheDocument()
    expect(screen.getByText('All')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').at(-1)).toHaveTextContent('The rest3')
  })

  it('draws a scatter plot on tidy axes, each point with both values in their units', async () => {
    render(<ChartBlock code={json(SCATTER)} />)
    expect(screen.getByRole('figure')).toHaveTextContent('Scatter plot')
    expect(screen.getByRole('group', { name: SCATTER.title })).toBeInTheDocument()
    for (const tick of ['80%', '95%', '1', '4']) expect(screen.getByText(tick)).toBeInTheDocument()
    await userEvent.hover(document.querySelector('[data-point="Claims"]')!)
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(
      /Claims\s*First reply\s*3.8 h\s*Satisfaction\s*81%/,
    )
  })

  it('names a one-series scatter plot’s table rows for their points', async () => {
    render(<ChartBlock code={json(SCATTER)} />)
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('First reply'),
      expect.stringMatching(/^Billing/),
      expect.stringMatching(/^Claims/),
    ])
  })

  it('lists a scatter plot’s points as a table, a row a point', async () => {
    render(
      <ChartBlock
        code={JSON.stringify({
          type: 'scatter',
          title: 'Models',
          x: { unit: 'words' },
          series: [
            { name: 'Large', points: [{ x: 420, y: 92, label: 'Q1' }] },
            { name: 'Small', points: [{ x: 180, y: 74 }] },
          ],
        })}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    const table = screen.getByRole('table', { name: 'Models' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['', 'x (words)', 'y'])
    expect(
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.textContent),
    ).toEqual(['Q1 (Large)42092', 'Small18074'])
  })
})

describe('parseChart axis titles', () => {
  const titles = { x: { title: 'Week' }, y: { title: 'Tickets closed' } }
  const CHARTS = [
    ['a heatmap', SPEC],
    ['bars', BARS],
    ['stacked bars', STACK],
    ['lines', LINES],
    ['an area', AREA],
  ] as const

  it.each(CHARTS)('reads the x and y titles of %s', (_, spec) => {
    expect(parseChart(json(spec, titles))).toMatchObject({ ok: true, spec: titles })
  })

  it('reads one title without the other, and none from an axis that has none', () => {
    expect(parseChart(json(BARS, { y: { title: 'Tickets' } }))).toMatchObject({
      ok: true,
      spec: { y: { title: 'Tickets' } },
    })
    const parsed = parseChart(json(BARS, { x: {}, y: {} }))
    expect(parsed.ok && parsed.spec).not.toHaveProperty('x')
    expect(parsed.ok && parsed.spec).not.toHaveProperty('y')
  })

  it.each(CHARTS)('refuses an axis that is not a title, on %s', (_, spec) => {
    for (const axis of ['Week', ['Week'], { title: 3 }, null])
      expect(parseChart(json(spec, { x: axis }))).toEqual({ ok: false, reason: 'shape' })
    expect(parseChart(json(spec, { y: { title: false } }))).toEqual({ ok: false, reason: 'shape' })
  })

  it('gives a pie no axes', () => {
    expect(parseChart(json(PIE, titles))).toMatchObject({ ok: true })
    const parsed = parseChart(json(PIE, titles))
    expect(parsed.ok && parsed.spec).not.toHaveProperty('x')
  })
})

describe('ChartBlock axis titles', () => {
  const titles = { x: { title: 'Week' }, y: { title: 'Tickets closed' } }

  it.each([
    ['a heatmap', SPEC],
    ['bars', BARS],
    ['stacked bars', STACK],
    ['lines', LINES],
    ['an area', AREA],
  ])('writes both beside the axes of %s, the y title up the side', (_, spec) => {
    render(<ChartBlock code={json(spec, titles)} />)
    expect(screen.getByText('Week')).toHaveClass('text-center')
    expect(screen.getByText('Tickets closed')).toHaveClass(
      'rotate-180',
      '[writing-mode:vertical-rl]',
    )
  })

  it('writes none unless it is given, and none for a list of bars on its side', () => {
    const { rerender } = render(<ChartBlock code={json(BARS)} />)
    expect(screen.queryByText('Week')).not.toBeInTheDocument()
    rerender(<ChartBlock code={json(BARS, { ...titles, horizontal: true })} />)
    expect(screen.queryByText('Week')).not.toBeInTheDocument()
    expect(screen.queryByText('Tickets closed')).not.toBeInTheDocument()
  })
})

describe('ChartBlock with nothing to draw', () => {
  it.each([
    ['bars', json(BARS, { labels: [], values: [] })],
    ['bars on their side', json(BARS, { labels: [], values: [], horizontal: true })],
    ['stacked bars', json(STACK, { series: [] })],
    ['lines', json(LINES, { labels: [], series: [] })],
    ['areas', json(AREA, { labels: [], values: [] })],
    ['a pie of zeros', json(PIE, { values: [0, 0, 0] })],
    ['a scatter plot with no points', json(SCATTER, { points: [] })],
    ['a heatmap with no rows', withSpec({ rows: [], values: [] })],
    [
      'a heatmap of missing cells',
      withSpec({
        values: [
          [null, null],
          [null, null],
        ],
      }),
    ],
  ])('draws %s as an empty state, named for the chart', (_, code) => {
    render(<ChartBlock code={code} />)
    const empty = document.querySelector('[data-empty]')!
    expect(empty).toHaveTextContent('No data to show')
    expect(empty).toHaveAttribute('aria-label')
    expect(screen.queryByText(/error/)).toBeNull()
  })

  it('says so in its own words, in the table too', async () => {
    render(
      <ChartBlock
        code={json(BARS, { labels: [], values: [] })}
        labels={{ empty: 'Nothing closed yet' }}
      />,
    )
    expect(document.querySelector('[data-empty]')).toHaveTextContent('Nothing closed yet')
    await userEvent.click(screen.getByRole('button', { name: 'Show chart as a table' }))
    expect(screen.getByRole('table')).toHaveTextContent('Nothing closed yet')
  })
})

describe('a fence that used to throw', () => {
  it.each(['constructor', 'valueOf', 'toString', '__proto__', 'hasOwnProperty'])(
    'names the type %s as unsupported',
    (type) => {
      const code = JSON.stringify({ type })
      expect(parseChart(code)).toEqual({ ok: false, reason: 'unsupported' })
      expect(describeChart(code)).toBe('Chart')
    },
  )

  it('draws values too small for toFixed', () => {
    const code = JSON.stringify({ type: 'line', labels: ['a', 'b'], values: [1e-101, 2e-101] })
    render(<ChartBlock code={code} />)
    expect(document.querySelector('[data-chart="line"]')).toBeInTheDocument()
  })
})

describe('ChartBlock with very long data', () => {
  // A column or scatter chart takes seconds to draw this many in jsdom; `minMax` covers them.
  it('draws a line of more values than Math.max can be given at once', () => {
    const values = Array.from({ length: 130_000 }, (_, i) => i % 100)
    const labels = values.map((_, i) => `p${i}`)
    render(<ChartBlock code={JSON.stringify({ type: 'line', title: 'Load', labels, values })} />)
    expect(document.querySelector('[data-chart="line"]')).toBeInTheDocument()
  })
})
