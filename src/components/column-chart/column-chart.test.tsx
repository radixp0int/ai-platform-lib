import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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
