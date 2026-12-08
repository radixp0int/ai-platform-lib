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
    expect(parseFloat(bar.style.height)).toBeLessThan(1)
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
    expect(plot().querySelector('[data-column]')!.parentElement).toHaveStyle({ gap: '8px' })
    rerender(<ColumnChart label="Errors" labels={LABELS} series={SERIES} height={200} />)
    expect(plot()).toHaveStyle({ height: '200px' })
  })
})
