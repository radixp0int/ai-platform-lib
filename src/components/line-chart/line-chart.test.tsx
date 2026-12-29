import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LineChart } from './line-chart'

/** The chart's drawing, inside the plot the keys and the pointer work on. */
const drawing = (name?: string) =>
  screen.getByRole('group', name ? { name } : undefined).querySelector('svg')!

/** The read-out as drawn. What the keys say aloud is a copy of it. */
const readout = () => document.querySelector<HTMLElement>('[data-tooltip]')!

describe('LineChart', () => {
  it('reads values under the pointer, clamps its bounds and clears the readout on leave', () => {
    const labels = Array.from({ length: 12 }, (_, i) => `Day ${i + 1}`)
    render(
      <LineChart
        label="Requests"
        labels={labels}
        series={[
          { name: 'Actual', values: labels.map((_, i) => i) },
          { name: 'Target', values: labels.map(() => 8), dash: 'dashed' },
        ]}
        min={0}
        max={12}
        ticks={[0, 6, 12]}
        format={(n) => `${n} requests`}
        area
        endMarker
      />,
    )
    const svg = drawing('Requests'),
      plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 600 } as DOMRect)
    for (const [clientX, day, value] of [
      [50, 'Day 1', '0 requests'],
      [400, 'Day 7', '6 requests'],
      [800, 'Day 12', '11 requests'],
    ] as const) {
      fireEvent.pointerMove(plot, { clientX })
      expect(within(readout()).getByText(day)).toBeInTheDocument()
      expect(within(readout()).getByText(value)).toBeInTheDocument()
    }
    fireEvent.pointerLeave(plot)
    expect(readout()).not.toBeInTheDocument()
    expect(svg.querySelectorAll('[data-series]')).toHaveLength(2)
    expect(screen.queryByText('Day 2')).not.toBeInTheDocument()
  })
  it('centers a single data point, and shows an empty state with no data', () => {
    const { rerender } = render(
      <LineChart
        label="One day"
        labels={['Today']}
        series={[{ name: 'Count', values: [4], dash: 'dotted' }]}
        min={0}
        max={10}
        ticks={[]}
        format={String}
      />,
    )
    expect(drawing().querySelector('[data-series]')).toHaveAttribute('d', 'M300.0,111.2')
    // A lone move draws no line, so the point carries a marker of its own.
    expect(document.querySelectorAll('[data-marker]')).toHaveLength(1)
    rerender(
      <LineChart
        label="Empty"
        labels={[]}
        series={[]}
        min={0}
        max={1}
        ticks={[]}
        format={String}
        area
        endMarker
      />,
    )
    expect(screen.getByRole('group', { name: 'Empty' })).toHaveTextContent('No data to show')
    expect(screen.queryByRole('img')).toBeNull()
    rerender(
      <LineChart
        label="Empty"
        labels={['Mon']}
        series={[]}
        min={0}
        max={1}
        ticks={[]}
        format={String}
        empty="Nothing yet"
        height={120}
      />,
    )
    expect(screen.getByRole('group', { name: 'Empty' })).toHaveTextContent('Nothing yet')
    expect(screen.getByRole('group')).toHaveStyle({ minHeight: '120px' })
  })

  it('writes the read-out its own way when told, and the axis as before', () => {
    render(
      <LineChart
        label="Hours"
        labels={['Jan', 'Feb']}
        series={[{ name: 'Median', values: [5.2, 4.6] }]}
        min={0}
        max={6}
        ticks={[0, 3, 6]}
        format={String}
        readout={(v) => `${v} hours`}
      />,
    )
    const plot = drawing('Hours').parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 0 })
    expect(within(readout()).getByText('5.2 hours')).toBeInTheDocument()
    expect(screen.getByText('6')).toBeInTheDocument()
  })

  it('draws a line, its markers and its key in the colour it is given', () => {
    render(
      <LineChart
        label="Hours"
        labels={['Jan', 'Feb']}
        series={[
          { name: 'Median', values: [5, 4] },
          { name: 'Target', values: [4, 4], dash: 'dotted', color: 'var(--color-success)' },
        ]}
        min={0}
        max={6}
        ticks={[0, 3, 6]}
        format={String}
      />,
    )
    const svg = drawing('Hours')
    expect(svg.querySelector('[data-series="Median"]')).toHaveAttribute('stroke', 'currentColor')
    expect(svg.querySelector('[data-series="Target"]')).toHaveAttribute(
      'stroke',
      'var(--color-success)',
    )
    const plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 0 })
    const keys = [...readout().querySelectorAll('svg')]
    expect(keys.map((k) => k.style.color)).toEqual(['', 'var(--color-success)'])
    const markers = [...plot.querySelectorAll<HTMLElement>('span.rounded-full')]
    expect(markers.map((m) => m.style.background)).toEqual(['', 'var(--color-success)'])
  })
})

describe('LineChart stacked', () => {
  const series = [
    { name: 'Chat', values: [4, 6], color: 'red' },
    { name: 'Email', values: [2, 3], color: 'blue' },
  ]

  it('piles each series on the one before, from zero, with a gap between bands', () => {
    const { container } = render(
      <LineChart
        label="Questions"
        labels={['Mon', 'Tue']}
        series={series}
        min={0}
        max={10}
        ticks={[0, 10]}
        format={String}
        height={108}
        stacked
      />,
    )
    // y(v) = 108 - v / 10 * 100: Chat runs 0→4 and 0→6, Email 4→6 and 6→9.
    expect(container.querySelector('[data-series="Chat"]')).toHaveAttribute(
      'd',
      'M0.0,68.0 L600.0,48.0 L600.0,108.0 L0.0,108.0 Z',
    )
    expect(container.querySelector('[data-series="Email"]')).toHaveAttribute(
      'd',
      'M0.0,48.0 L600.0,18.0 L600.0,48.0 L0.0,68.0 Z',
    )
    expect(container.querySelector('[data-series="Email"]')).toHaveAttribute('fill', 'blue')
    // A gap is cut along the top of every band but the last.
    const cuts = [...container.querySelectorAll('mask path')].map((p) => p.getAttribute('d'))
    expect(cuts).toEqual(['M0.0,68.0 L600.0,48.0'])
    const id = container.querySelector('mask')!.id
    expect(container.querySelector('[data-series="Chat"]')!.parentElement).toHaveAttribute(
      'mask',
      `url(#${id})`,
    )
  })

  it('reads each band top down, then their total, with a marker at the top of each', () => {
    const { container } = render(
      <LineChart
        label="Questions"
        labels={['Mon', 'Tue']}
        series={series}
        min={0}
        max={10}
        ticks={[0, 10]}
        format={(v) => `${v} asked`}
        height={108}
        totalLabel="All"
        stacked
      />,
    )
    const plot = drawing().parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 590 })
    const rows = [...readout().children].map((row) => row.textContent)
    expect(rows).toEqual(['Tue', 'Email3 asked', 'Chat6 asked', 'All9 asked'])
    const tops = [...container.querySelectorAll<HTMLElement>('.rounded-full')].map(
      (m) => m.style.top,
    )
    expect(tops).toEqual(['44.4444%', '16.6667%'])
  })
})
/** A laid-out box, `width` by `height`, for a mocked `getBoundingClientRect`. */
const rect = (width: number, height: number) =>
  ({
    width,
    height,
    top: 0,
    left: 0,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON() {},
  }) as DOMRect

describe('LineChart axis labels', () => {
  afterEach(() => vi.restoreAllMocks())
  const draw = () =>
    render(
      <LineChart
        label="Sales"
        labels={['Mon', 'Tue', 'Wed']}
        series={[{ name: 'Sales', values: [1000, 2000, 3000] }]}
        min={0}
        max={3000}
        ticks={[0, 1500, 3000]}
        format={(v) => `$${v}`}
      />,
    )
  const plot = () => drawing('Sales').parentElement!
  const foot = () => document.querySelector<HTMLElement>('[data-chart] > div:last-child')!

  it('keeps its 40px for short y labels', () => {
    draw()
    expect(plot()).toHaveStyle({ left: '40px' })
    expect(foot()).toHaveStyle({ marginLeft: '40px' })
    expect(screen.getByText('$3000')).toHaveStyle({ width: '34px' })
  })

  it('makes room for a y label wider than that, so it never runs into the plot', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.classList.contains('invisible') ? rect(52, 11) : rect(0, 0)
    })
    draw()
    // The widest label and the 6px gap before the plot.
    expect(plot()).toHaveStyle({ left: '58px' })
    expect(foot()).toHaveStyle({ marginLeft: '58px' })
    expect(screen.getByText('$3000')).toHaveStyle({ width: '52px' })
    expect(screen.getByText('$3000')).toHaveClass('whitespace-nowrap')
  })
})

describe('LineChart axis titles', () => {
  const draw = (props: Partial<Parameters<typeof LineChart>[0]> = {}) =>
    render(
      <LineChart
        label="Sales"
        labels={['Mon', 'Tue', 'Wed']}
        series={[{ name: 'Sales', values: [1000, 2000, 3000] }]}
        min={0}
        max={3000}
        ticks={[0, 1500, 3000]}
        format={(v) => `$${v}`}
        {...props}
      />,
    )
  const plot = () => drawing('Sales').parentElement!
  const foot = () => document.querySelector<HTMLElement>('[data-chart] > .h-4')!

  it('draws neither unless asked, and keeps the plot where it was', () => {
    draw()
    expect(plot()).toHaveStyle({ left: '40px' })
    expect(foot().nextElementSibling).toBeNull()
  })

  it('stands the y title up the left edge, reading bottom to top, with the plot over for it', () => {
    draw({ yTitle: 'Revenue' })
    const title = screen.getByText('Revenue')
    expect(title).toHaveClass('rotate-180', '[writing-mode:vertical-rl]')
    // 20px for the title, then the labels, then the plot.
    expect(screen.getByText('$3000')).toHaveStyle({ left: '20px', width: '34px' })
    expect(plot()).toHaveStyle({ left: '60px' })
    expect(foot()).toHaveStyle({ marginLeft: '60px' })
  })

  it('centres the x title under the labels, lined up with the plot', () => {
    draw({ xTitle: 'Day', yTitle: 'Revenue' })
    const title = screen.getByText('Day')
    expect(title).toHaveClass('text-center')
    expect(title).toHaveStyle({ marginLeft: '60px' })
    expect(foot().nextElementSibling).toBe(title)
  })
})

describe('LineChart filling its parent', () => {
  afterEach(() => vi.restoreAllMocks())
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const draw = () =>
    render(
      <LineChart
        label="Questions"
        labels={DAYS}
        series={[{ name: 'Questions', values: [1, 2, 3, 4, 3, 2, 1] }]}
        min={0}
        max={4}
        ticks={[0, 2, 4]}
        format={String}
        height="fill"
      />,
    )

  it('grows its plot into the parent and draws at the height it was laid out at', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.classList.contains('flex-1') ? rect(500, 240) : rect(0, 0)
    })
    const { container } = draw()
    const svg = drawing('Questions')
    expect(svg).toHaveAttribute('viewBox', '0 0 600 240')
    const plot = svg.closest('.relative')!
    expect(plot).toHaveClass('flex-1', 'min-h-24')
    expect(plot).not.toHaveAttribute('style')
    expect(container.querySelector('[data-chart]')).toHaveClass('h-full')
  })

  it('draws at its usual height until it has been laid out', () => {
    draw()
    expect(drawing('Questions')).toHaveAttribute('viewBox', '0 0 600 180')
  })

  it('thins the labels along its foot when they would run together', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this.classList.contains('h-4')) return rect(120, 16)
      return this.classList.contains('invisible') ? rect(40, 11) : rect(0, 0)
    })
    const { container } = draw()
    const foot = [...container.querySelectorAll('.h-4 > span')]
      .map((s) => s.textContent)
      .filter(Boolean)
    expect(foot).toEqual(['Mon', 'Sun'])
  })
})

describe('LineChart by touch, and compact', () => {
  afterEach(() => vi.restoreAllMocks())
  const draw = () =>
    render(
      <div>
        <LineChart
          label="Questions"
          labels={['Mon', 'Tue', 'Wed']}
          series={[{ name: 'Questions', values: [1, 2, 3] }]}
          min={0}
          max={4}
          ticks={[0, 2, 4]}
          format={String}
        />
        <p>Elsewhere</p>
      </div>,
    )

  it('keeps a tap’s read-out when the finger lifts, until a tap outside', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect(400, 180))
    draw()
    const reader = drawing('Questions').parentElement!
    expect(reader).toHaveClass('touch-pan-y')
    fireEvent.pointerDown(reader, { pointerType: 'touch', clientX: 200 })
    fireEvent.pointerLeave(reader, { pointerType: 'touch' })
    expect(readout()).toHaveTextContent('Tue')
    fireEvent.pointerDown(screen.getByText('Elsewhere'), { pointerType: 'touch' })
    expect(readout()).toBeNull()
  })

  it('is shorter under 24rem', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect(300, 0))
    draw()
    expect(drawing('Questions')).toHaveAttribute('viewBox', '0 0 600 140')
  })
})

describe('LineChart with one point', () => {
  const one = {
    label: 'One day',
    labels: ['Dec 22'],
    series: [
      { name: 'Opened', values: [4] },
      { name: 'Closed', values: [3] },
    ],
    min: 0,
    max: 10,
    ticks: [0, 10],
    format: String,
  }
  const markers = () => document.querySelectorAll('[data-marker]')

  it.each([
    ['lines', {}],
    ['a stack', { stacked: true }],
    ['an end marker', { endMarker: true }],
  ])('marks each series once at rest, with %s', (_, extra) => {
    render(<LineChart {...one} {...extra} />)
    expect(markers()).toHaveLength(2)
  })
})

describe('LineChart when its data changes under a readout', () => {
  const draw = (labels: string[], values: number[]) => (
    <LineChart
      label="Scores"
      labels={labels}
      series={[{ name: 'Score', values }]}
      min={0}
      max={10}
      ticks={[0, 10]}
      format={(v) => v.toFixed(1)}
    />
  )
  const pointAtEnd = () => {
    const plot = drawing('Scores').parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 600 })
  }

  it('puts the readout away when its point is gone, and does not bring it back', () => {
    const { rerender } = render(draw(['a', 'b', 'c'], [1, 2, 3]))
    pointAtEnd()
    rerender(draw(['a', 'b'], [1, 2]))
    expect(readout()).not.toBeInTheDocument()
    rerender(draw(['a', 'b', 'c'], [1, 2, 3]))
    expect(readout()).not.toBeInTheDocument()
  })

  it('leaves a series with no value out of the readout', () => {
    render(draw(['a', 'b', 'c'], [1, 2]))
    pointAtEnd()
    expect(readout()).toHaveTextContent('c')
    expect(readout()).not.toHaveTextContent('Score')
  })
})

describe('LineChart by keyboard', () => {
  it('steps along its points with the arrows, saying each, and Escape puts the read-out away', () => {
    render(
      <LineChart
        label="Questions"
        labels={['Mon', 'Tue', 'Wed']}
        series={[{ name: 'Asked', values: [1, 2, 3] }]}
        min={0}
        max={4}
        ticks={[0, 2, 4]}
        format={(v) => `${v} asked`}
      />,
    )
    const plot = screen.getByRole('group', { name: 'Questions' })
    const said = () => document.querySelector('[aria-live="polite"]')!
    expect(plot).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(plot, { key: 'ArrowRight' })
    expect(said()).toHaveTextContent('Mon')
    expect(said()).toHaveTextContent('1 asked')
    fireEvent.keyDown(plot, { key: 'End' })
    expect(said()).toHaveTextContent('3 asked')
    expect(readout()).toHaveTextContent('Wed')
    fireEvent.keyDown(plot, { key: 'Escape' })
    expect(readout()).toBeNull()
    expect(said()).toBeEmptyDOMElement()
  })
})
