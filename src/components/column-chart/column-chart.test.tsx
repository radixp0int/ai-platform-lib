import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColumnChart } from './column-chart'
import type { ColumnSeries } from './types'

const LABELS = ['Mon', 'Tue', 'Wed']
const SERIES: ColumnSeries[] = [
  { name: 'Timeouts', values: [3, 0, 2], color: 'red' },
  { name: 'Stale', values: [1, 4, 0], color: 'orange' },
  { name: 'Other', values: [0, 2, 1], color: 'blue' },
]

const plot = () => screen.getByRole('group', { name: 'Errors by type' })
const column = (label: string) => document.querySelector(`[data-column="${label}"]`)!
const live = () => document.querySelector('[aria-live]')!
const segments = (label: string) =>
  [...column(label).querySelectorAll<HTMLElement>('[data-segment]')].map((s) => ({
    name: s.dataset.segment,
    grow: s.style.flexGrow,
    rounded: s.className.includes('rounded-t-'),
  }))

describe('ColumnChart stacked', () => {
  it('stacks each column into its types, in the order given', () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    expect(segments('Mon').map((s) => s.name)).toEqual(['Timeouts', 'Stale'])
    expect(segments('Mon').map((s) => s.grow)).toEqual(['3', '1'])
  })

  it('leaves a type out of a column where it is nothing', () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    expect(segments('Tue').map((s) => s.name)).toEqual(['Stale', 'Other'])
    expect(segments('Wed').map((s) => s.name)).toEqual(['Timeouts', 'Other'])
  })

  it('rounds only the top segment of a column', () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    expect(segments('Mon').map((s) => s.rounded)).toEqual([false, true])
    expect(segments('Tue').map((s) => s.rounded)).toEqual([false, true])
  })

  it('sizes the axis to the tallest total, not the tallest type', () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    // The totals are 4, 6 and 3, so the axis runs 0, 3, 6.
    for (const tick of ['0', '3', '6']) expect(screen.getByText(tick)).toBeInTheDocument()
  })

  it('draws a key for the types, unless told not to', () => {
    const { rerender } = render(
      <ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />,
    )
    expect(screen.getByRole('list')).toHaveTextContent('TimeoutsStaleOther')
    rerender(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} legend={false} />)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('writes the tooltip as the total, then each type from the top of the stack', async () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    await userEvent.hover(column('Tue'))
    const tip = document.querySelector('[data-tooltip]')!
    expect(tip.textContent).toBe('Tue6Other2Stale4Timeouts0')
  })

  it('leaves the tooltip to `describe` when given one', async () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        series={SERIES}
        describe={(i) => `${LABELS[i]} in my words`}
      />,
    )
    await userEvent.hover(column('Wed'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent('Wed in my words')
  })
})

describe('ColumnChart keys', () => {
  const chart = () => (
    <ColumnChart
      label="Errors by type"
      labels={LABELS}
      series={SERIES}
      describe={(i) => `${LABELS[i]} column`}
    />
  )

  it('takes focus and shows nothing until a key is pressed', async () => {
    render(chart())
    await userEvent.tab()
    expect(plot()).toHaveFocus()
    expect(document.querySelector('[data-tooltip]')).toBeNull()
  })

  it('steps through the columns and says each one aloud', async () => {
    render(chart())
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect(live()).toHaveTextContent('Mon column')
    await userEvent.keyboard('{ArrowRight}')
    expect(live()).toHaveTextContent('Tue column')
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(live()).toHaveTextContent('Mon column')
  })

  it('starts from the far end going left, and Home and End jump', async () => {
    render(chart())
    await userEvent.tab()
    await userEvent.keyboard('{ArrowLeft}')
    expect(live()).toHaveTextContent('Wed column')
    await userEvent.keyboard('{Home}')
    expect(live()).toHaveTextContent('Mon column')
    await userEvent.keyboard('{End}')
    expect(live()).toHaveTextContent('Wed column')
  })

  it('puts the tooltip away on Escape and when focus leaves', async () => {
    render(
      <>
        {chart()}
        <button type="button">After</button>
      </>,
    )
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.querySelector('[data-tooltip]')).not.toBeNull()
    await userEvent.keyboard('{Escape}')
    expect(document.querySelector('[data-tooltip]')).toBeNull()
    await userEvent.keyboard('{ArrowRight}')
    await userEvent.tab()
    expect(document.querySelector('[data-tooltip]')).toBeNull()
  })

  it('does not read a pointer’s tooltip aloud', async () => {
    render(chart())
    await userEvent.hover(column('Tue'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent('Tue column')
    expect(live()).toBeEmptyDOMElement()
  })
})

describe('ColumnChart one bar a day', () => {
  it('is still a chart named by its label, with a column per value', () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        describe={(i) => `${LABELS[i]}`}
      />,
    )
    expect(plot()).toBeInTheDocument()
    expect(document.querySelectorAll('[data-column]')).toHaveLength(3)
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})

describe('ColumnChart axis', () => {
  it('draws the gridlines it is given, written its way, the last the top', () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        describe={(i) => `${LABELS[i]}`}
        ticks={[0, 2500, 5000, 7500]}
        format={(v) => `${v / 1000}K`}
      />,
    )
    for (const tick of ['0K', '2.5K', '5K', '7.5K'])
      expect(screen.getByText(tick)).toBeInTheDocument()
    // 6 of a 7,500 top is a sliver, not the full height the default axis would give it.
    const bar = column('Tue').querySelector<HTMLElement>('[style*="height"]')!
    expect(parseFloat(bar.style.height)).toBe(1)
  })

  it('gives fractions under one an axis of their own size', () => {
    render(
      <ColumnChart label="Rates" labels={['A', 'B']} values={[0.001, 0.003]} describe={String} />,
    )
    expect(screen.getByText('0.004')).toBeInTheDocument()
  })

  it('draws the other columns when one value is not a number', async () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={['Mon', 'Tue']}
        series={[{ name: 'Timeouts', values: [Number.NaN, 4] }]}
      />,
    )
    expect(document.body).not.toHaveTextContent('NaN')
    await userEvent.hover(column('Mon'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(/Mon–Timeouts–/)
  })

  it('groups the digits of a stacked tooltip', async () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={['Mon']}
        series={[{ name: 'Timeouts', values: [1234], color: 'red' }]}
      />,
    )
    await userEvent.hover(column('Mon'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(/1.234/)
  })
})

describe('ColumnChart with many columns', () => {
  afterEach(() => vi.restoreAllMocks())
  const WIDTH = 870
  const days = Array.from({ length: 200 }, (_, i) => `Day ${i + 1}`)

  it('closes the gaps so every column and its label fit the plot', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: WIDTH,
      left: 0,
      right: WIDTH,
    } as DOMRect)
    const values = days.map((_, i) => i % 9)
    render(<ColumnChart label="Errors by type" labels={days} values={values} describe={String} />)
    const columns =
      document.querySelector<HTMLElement>('[data-column]')!.parentElement!.parentElement!
    const labels = document.querySelector('[aria-live]')!.nextElementSibling as HTMLElement
    const gap = parseFloat(columns.style.gap)
    // The gaps take no more than a third of the plot, and the labels keep the same ones.
    expect(gap * (days.length - 1)).toBeLessThanOrEqual(WIDTH / 3)
    expect(labels.style.gap).toBe(columns.style.gap)
    // Neither a column nor its bar has a width of its own that 200 of them could not fit in.
    const slot = columns.firstElementChild!
    expect(slot).toHaveClass('min-w-0')
    expect(slot.firstElementChild).not.toHaveClass('min-w-1')
  })
})

describe('ColumnChart with a line', () => {
  afterEach(() => vi.restoreAllMocks())
  // jsdom has no layout: the plot is 480px wide, so with a 12px gap each of the
  // three columns is 152px, centred at 76, 240 and 404.
  const measured = () =>
    vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 480, left: 0, right: 480 } as DOMRect)
  const line = { name: 'Average', values: [5, 5, 3] }
  const path = () => document.querySelector('[data-series="Average"]')!

  it('puts a point over the middle of each column, on the same axis', () => {
    measured()
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        describe={(i) => `${LABELS[i]}`}
        line={line}
      />,
    )
    // The axis runs to 6; 5 of 6 is a sixth down a 160px plot.
    expect(path().getAttribute('d')).toMatch(/^M76,26\.6+\d* L240,26\.6+\d* L404,80$/)
    expect(path()).toHaveAttribute('stroke', 'var(--color-ink-strong)')
  })

  it('takes the line into the axis, and its own colour', () => {
    measured()
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[1, 1, 1]}
        describe={(i) => `${LABELS[i]}`}
        line={{ name: 'Average', values: [1, 9, 1], color: 'var(--color-danger)' }}
      />,
    )
    for (const tick of ['0', '5', '10']) expect(screen.getByText(tick)).toBeInTheDocument()
    expect(path()).toHaveAttribute('stroke', 'var(--color-danger)')
  })

  it('names the bars and the line in the key', () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        name="Errors"
        describe={(i) => `${LABELS[i]}`}
        line={line}
      />,
    )
    expect(screen.getByRole('list')).toHaveTextContent('ErrorsAverage')
  })

  it('measures the plot when an empty chart receives data', () => {
    measured()
    const { rerender } = render(
      <ColumnChart
        label="Errors by type"
        labels={[]}
        values={[]}
        describe={(i) => LABELS[i]}
        line={line}
      />,
    )
    rerender(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        describe={(i) => LABELS[i]}
        line={line}
      />,
    )
    expect(document.querySelector('[data-series]')).not.toBeNull()
  })

  it('waits to draw the line until the plot has a width', () => {
    render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[4, 6, 3]}
        describe={(i) => `${LABELS[i]}`}
        line={line}
      />,
    )
    expect(document.querySelector('[data-series]')).toBeNull()
  })

  it('adds the line to a stacked column’s tooltip, and marks its point', async () => {
    measured()
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} line={line} />)
    expect(screen.getByRole('list')).toHaveTextContent('TimeoutsStaleOtherAverage')
    await userEvent.hover(column('Wed'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(/Average\s*3$/)
    expect(document.querySelector('svg circle')).toHaveAttribute('cx', '404')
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

describe('ColumnChart filling its parent', () => {
  afterEach(() => vi.restoreAllMocks())

  it('grows its plot into the parent and draws the columns to the height it was laid out at', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.getAttribute('role') === 'group' ? rect(280, 300) : rect(0, 0)
    })
    const { container } = render(
      <ColumnChart label="Errors" labels={LABELS} series={SERIES} height="fill" />,
    )
    const plot = screen.getByRole('group', { name: 'Errors' })
    expect(plot).toHaveClass('flex-1', 'min-h-24')
    expect(plot.style.height).toBe('')
    expect(container.querySelector('[data-chart]')).toHaveClass('h-full')
    // Tuesday's 6 is the top of the axis, so its column is the plot's 300px.
    expect(container.querySelector<HTMLElement>('[data-column="Tue"] > div')!.style.height).toBe(
      '300px',
    )
  })

  it('thins its labels when the widest does not fit its column', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this.getAttribute('role') === 'group') return rect(400, 160)
      return this.classList.contains('invisible') ? rect(130, 11) : rect(0, 0)
    })
    const { container } = render(<ColumnChart label="Errors" labels={LABELS} series={SERIES} />)
    const foot = [...container.querySelectorAll('[data-chart] > div[aria-hidden] > span')]
      .map((s) => s.textContent)
      .filter(Boolean)
    // Columns 137px apart, gap included, can't hold 130px and 8 of room: every other one.
    expect(foot).toEqual(['Mon', 'Wed'])
  })
})

describe('ColumnChart drawn compact', () => {
  afterEach(() => vi.restoreAllMocks())

  it('is shorter and sets its columns closer under 24rem, unless given a height', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.getAttribute('role') === 'group' ? rect(300, 0) : rect(0, 0)
    })
    const { rerender } = render(<ColumnChart label="Errors" labels={LABELS} series={SERIES} />)
    const plot = () => screen.getByRole('group', { name: 'Errors' })
    expect(plot()).toHaveStyle({ height: '128px' })
    // The column's target sits in a slot, and the slots are what the gap is between.
    expect(plot().querySelector('[data-column]')!.parentElement!.parentElement).toHaveStyle({
      gap: '8px',
    })
    rerender(<ColumnChart label="Errors" labels={LABELS} series={SERIES} height={200} />)
    expect(plot()).toHaveStyle({ height: '200px' })
  })
})

describe('ColumnChart axis labels', () => {
  afterEach(() => vi.restoreAllMocks())
  /** The widest label, drawn out of sight in a probe, laid out `width` wide; nothing else has a size. */
  const probesAt = (width: number) =>
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.classList.contains('invisible') ? rect(width, 11) : rect(0, 0)
    })
  const foot = () => document.querySelector<HTMLElement>('[data-chart] > div[aria-hidden]')!

  it('keeps its 30px for short y labels, the labels 6px clear of the plot', () => {
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    expect(plot()).toHaveStyle({ marginLeft: '30px' })
    expect(foot()).toHaveStyle({ marginLeft: '30px' })
    expect(screen.getByText('6')).toHaveStyle({ left: '-30px', width: '24px' })
  })

  it('makes room for a y label wider than that, so it never runs into the plot', () => {
    probesAt(40)
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    // The widest label and the 6px gap before the plot.
    expect(plot()).toHaveStyle({ marginLeft: '46px' })
    expect(foot()).toHaveStyle({ marginLeft: '46px' })
    expect(screen.getByText('6')).toHaveStyle({ left: '-46px', width: '40px' })
    expect(screen.getByText('6')).toHaveClass('whitespace-nowrap')
  })

  it('keeps room over the plot for the top label when no key stands there', () => {
    const root = () => document.querySelector('[data-chart]')
    const { rerender } = render(
      <ColumnChart
        label="Errors by type"
        labels={LABELS}
        values={[3, 6, 2]}
        describe={() => null}
      />,
    )
    expect(root()).toHaveClass('pt-2')
    // The key's gap is room enough.
    rerender(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} />)
    expect(root()).not.toHaveClass('pt-2')
    rerender(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} legend={false} />)
    expect(root()).toHaveClass('pt-2')
  })
})

describe('ColumnChart axis titles', () => {
  const draw = (titles: { xTitle?: string; yTitle?: string } = {}) =>
    render(<ColumnChart label="Errors by type" labels={LABELS} series={SERIES} {...titles} />)
  const foot = () => document.querySelector<HTMLElement>('[data-chart] > div[aria-hidden]')!

  it('draws neither unless asked, and keeps the plot where it was', () => {
    draw()
    expect(plot()).toHaveStyle({ marginLeft: '30px' })
    expect(foot().nextElementSibling).toBeNull()
  })

  it('stands the y title up the left edge, reading bottom to top, with the plot over for it', () => {
    draw({ yTitle: 'Errors per day' })
    const title = screen.getByText('Errors per day')
    expect(title).toHaveClass('rotate-180', '[writing-mode:vertical-rl]')
    // It takes 20px at the edge, which is the plot's 30px of labels and 20px back.
    expect(title.parentElement).toHaveStyle({ left: '-50px' })
    expect(plot()).toHaveStyle({ marginLeft: '50px' })
    expect(foot()).toHaveStyle({ marginLeft: '50px' })
    // The labels stay 6px clear of the plot.
    expect(screen.getByText('6')).toHaveStyle({ left: '-30px', width: '24px' })
  })

  it('centres the x title under the labels, lined up with the plot', () => {
    draw({ xTitle: 'Day of week' })
    const title = screen.getByText('Day of week')
    expect(title).toHaveClass('text-center')
    expect(title).toHaveStyle({ marginLeft: '30px' })
    expect(foot().nextElementSibling).toBe(title)
  })

  it('lines the x title up with the plot when both are given', () => {
    draw({ xTitle: 'Day of week', yTitle: 'Errors per day' })
    expect(screen.getByText('Day of week')).toHaveStyle({ marginLeft: '50px' })
  })
})

describe('ColumnChart hover target', () => {
  const target = (label: string) => column(label) as HTMLElement
  const bar = (label: string) => column(label).firstElementChild as HTMLElement
  const props = {
    label: 'Errors',
    labels: LABELS,
    // Given, or an unmeasured chart draws compact.
    height: 160,
    describe: (i: number) => LABELS[i],
  }

  it('is the column as drawn, not the room above it', () => {
    render(<ColumnChart {...props} values={[4, 6, 3]} />)
    // A 160px plot with 6 at the top: Wed's 3 is half of it, so is its target.
    expect(target('Wed').style.height).toBe('80px')
    expect(bar('Wed').style.height).toBe('80px')
    expect(target('Tue').style.height).toBe('160px')
  })

  it('is no wider than the column, so the gap between two answers nothing', () => {
    render(<ColumnChart {...props} values={[4, 6, 3]} />)
    expect(target('Wed')).toHaveClass('w-[72%]', 'max-w-[60px]')
    // The slot around it, the room a column has, listens to nothing.
    const slot = target('Wed').parentElement!
    expect(slot).not.toHaveAttribute('data-column')
  })

  it('keeps a 24px target at the foot of a column that is nothing, or a sliver', () => {
    render(<ColumnChart {...props} values={[0, 6, 0.1]} />)
    expect(parseFloat(bar('Mon').style.height)).toBe(0)
    expect(target('Mon').style.height).toBe('24px')
    expect(parseFloat(bar('Wed').style.height)).toBeLessThan(5)
    expect(target('Wed').style.height).toBe('24px')
  })

  it('reaches up to the line’s point when that is higher than the column', () => {
    render(
      <ColumnChart {...props} values={[1, 6, 3]} line={{ name: 'Average', values: [5, 5, 5] }} />,
    )
    // Mon's column is 1 of 6 (27px) and the line's point 5 of 6 (133px): the target takes in both.
    expect(parseFloat(target('Mon').style.height)).toBeCloseTo(133.33, 1)
    expect(parseFloat(bar('Mon').style.height)).toBeCloseTo(26.67, 1)
    // Where the column is the higher, the column sets it.
    expect(target('Tue').style.height).toBe('160px')
  })

  it('hangs the tooltip off the target, so it sits over the column and not over the plot’s top', async () => {
    render(<ColumnChart {...props} values={[4, 6, 3]} />)
    await userEvent.hover(target('Wed'))
    const tip = document.querySelector('[data-tooltip]')!
    expect(tip.parentElement).toBe(target('Wed'))
    expect(tip).toHaveClass('bottom-full')
  })
})

describe('ColumnChart gaps, label steps and missing values', () => {
  afterEach(() => vi.restoreAllMocks())

  const tip = (j: number) => `Column ${j}`
  const named = (n: number) => Array.from({ length: n }, (_, i) => `D${i + 1}`)
  const measured = (width: number) =>
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.getAttribute('role') === 'group' ? rect(width, 0) : rect(0, 0)
    })
  const gap = () =>
    (document.querySelector('[data-column]')!.parentElement!.parentElement as HTMLElement).style.gap

  it.each([
    [5, '12px'],
    [12, '6px'],
    [25, '3px'],
  ])('sets %i columns %s apart at full size, closer the more there are', (n, expected) => {
    measured(500)
    render(
      <ColumnChart label="Days" labels={named(n)} values={named(n).map(() => 1)} describe={tip} />,
    )
    expect(gap()).toBe(expected)
  })

  it.each([
    [5, '8px'],
    [12, '4px'],
    [25, '2px'],
  ])('and %i columns %s apart when drawn compact', (n, expected) => {
    measured(300)
    render(
      <ColumnChart label="Days" labels={named(n)} values={named(n).map(() => 1)} describe={tip} />,
    )
    expect(gap()).toBe(expected)
  })

  it('names every column when there are few, and thins the names when there are many', () => {
    measured(500)
    const names = () => document.querySelectorAll('[aria-hidden="true"] > span > span.min-w-full')
    const { unmount } = render(
      <ColumnChart label="Days" labels={named(5)} values={named(5).map(() => 1)} describe={tip} />,
    )
    expect(names()).toHaveLength(5)
    unmount()
    render(
      <ColumnChart
        label="Days"
        labels={named(25)}
        values={named(25).map(() => 1)}
        describe={tip}
      />,
    )
    expect(names().length).toBeLessThan(25)
  })

  it('counts a value a series or the line does not give as nothing', async () => {
    measured(500)
    render(
      <ColumnChart
        label="Days"
        labels={['A', 'B', 'C']}
        height={160}
        series={[{ name: 'Seen', values: [3] }]}
        line={{ name: 'Average', values: [2] }}
      />,
    )
    await userEvent.hover(column('C'))
    const tip = document.querySelector('[data-tooltip]')!
    expect(tip).toHaveTextContent(/Seen\s*0/)
    expect(tip).toHaveTextContent(/Average\s*0/)
    // The marker stands at the foot of the chart, where nothing is.
    expect(document.querySelector('circle')).toHaveAttribute('cy', '160')
  })

  it('shades the rest of a column faint, and a column all in the part is rounded and whole', () => {
    render(
      <ColumnChart
        label="Days"
        labels={['A', 'B', 'C']}
        height={160}
        values={[10, 5, 5]}
        part={[4, 5]}
        describe={tip}
      />,
    )
    const spans = (label: string) => [...column(label).querySelectorAll<HTMLElement>('span.block')]
    // A: four of ten, solid, and the rest faint.
    expect(spans('A').map((s) => s.className.includes('bg-accent/20'))).toEqual([false, true])
    expect(spans('A')[0]).not.toHaveClass('rounded-t-check')
    // B: all of it, so one rounded solid bar.
    expect(spans('B')).toHaveLength(1)
    expect(spans('B')[0]).toHaveClass('rounded-t-check')
    // C has no part given: all faint.
    expect(spans('C').map((s) => s.className.includes('bg-accent/20'))).toEqual([true])
  })
})

describe('ColumnChart with one column', () => {
  afterEach(() => vi.restoreAllMocks())

  it('marks the point of its line, which has no segment to draw', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 480,
      left: 0,
      right: 480,
    } as DOMRect)
    render(
      <ColumnChart
        label="Errors by type"
        labels={['Mon']}
        values={[3]}
        line={{ name: 'Target', values: [2] }}
        describe={String}
      />,
    )
    expect(document.querySelector('svg circle')).toHaveAttribute('cx', '240')
  })
})
