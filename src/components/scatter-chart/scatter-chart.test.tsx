import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScatterChart } from './scatter-chart'
import type { ScatterChartProps } from './types'

const props: ScatterChartProps = {
  label: 'Satisfaction against first reply',
  series: [
    {
      name: 'Teams',
      points: [
        { label: 'Claims', x: 4, y: 80 },
        { label: 'Billing', x: 1, y: 95 },
        { label: 'Payments', x: 6, y: 70 },
      ],
    },
  ],
  x: { ticks: [0, 4, 8], title: 'First reply (hours)', readout: (v) => `${v} h` },
  y: { ticks: [60, 80, 100], title: 'Satisfaction', format: (v) => `${v}%` },
}

const point = (name: string) => document.querySelector<HTMLElement>(`[data-point="${name}"]`)!
const tooltip = () => document.querySelector('[data-tooltip]')
const live = () => document.querySelector('[aria-live]')

describe('ScatterChart', () => {
  it('is a chart named by its label, a dot a point, placed along both axes', () => {
    render(<ScatterChart {...props} />)
    expect(screen.getByRole('group', { name: props.label })).toBeInTheDocument()
    expect(point('Claims').style.left).toBe('50%')
    expect(point('Claims').style.top).toBe('50%')
    expect(point('Billing').style.top).toBe('12.5%')
  })

  it('writes each axis, its ticks and its title', () => {
    render(<ScatterChart {...props} />)
    for (const text of ['60%', '100%', '0', '8', 'First reply (hours)', 'Satisfaction'])
      expect(screen.getByText(text)).toBeInTheDocument()
  })

  it('makes each target round, a 24px circle round a 10px dot, so its corners answer nothing', () => {
    render(<ScatterChart {...props} />)
    expect(point('Claims')).toHaveClass('size-6', 'rounded-full')
  })

  it('writes the y title up the left of the plot, reading bottom to top', () => {
    render(<ScatterChart {...props} />)
    const title = screen.getByText('Satisfaction')
    expect(title).toHaveClass('rotate-180', '[writing-mode:vertical-rl]')
    // Left of the y labels, which keep clear of it, and the plot takes the room.
    expect(title.parentElement).toHaveClass('left-0', 'w-4')
    expect(screen.getByText('100%')).toHaveStyle({ left: '20px', width: '34px' })
    expect(screen.getByRole('group', { name: props.label })).toHaveStyle({ left: '60px' })
  })

  it('writes the x title under the plot', () => {
    render(<ScatterChart {...props} />)
    expect(screen.getByText('First reply (hours)')).toHaveClass('mt-1', 'text-center')
  })

  it('names the point under the pointer and gives both values', async () => {
    render(<ScatterChart {...props} />)
    await userEvent.hover(point('Claims'))
    expect(tooltip()).toHaveTextContent(/Claims\s*First reply \(hours\)\s*4 h\s*Satisfaction\s*80%/)
    await userEvent.unhover(point('Claims'))
    expect(tooltip()).toBeNull()
  })

  it('hangs the tooltip under a point near the top, so it stays in the card', async () => {
    render(<ScatterChart {...props} />)
    await userEvent.hover(point('Billing'))
    expect(tooltip()).toHaveClass('top-full')
    await userEvent.hover(point('Payments'))
    expect(tooltip()).toHaveClass('bottom-full')
  })

  it('steps through the points from left to right and says each aloud', async () => {
    render(<ScatterChart {...props} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(live()).toHaveTextContent('Billing')
    await userEvent.keyboard('{ArrowRight}')
    expect(live()).toHaveTextContent('Claims')
    await userEvent.keyboard('{End}')
    expect(live()).toHaveTextContent('Payments')
    await userEvent.keyboard('{ArrowRight}')
    expect(live()).toHaveTextContent('Payments')
    await userEvent.keyboard('{Home}{ArrowLeft}')
    expect(live()).toHaveTextContent('Billing')
    await userEvent.keyboard('{Escape}')
    expect(tooltip()).toBeNull()
  })

  it('starts from the last point going back, and ignores other keys', async () => {
    render(<ScatterChart {...props} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{Enter}')
    expect(tooltip()).toBeNull()
    await userEvent.keyboard('{ArrowUp}')
    expect(live()).toHaveTextContent('Payments')
  })

  it('keys several series by colour and shape, names a labelled point’s series, and draws three at most', async () => {
    const series = ['A', 'B', 'C', 'D'].map((name, k) => ({
      name,
      points: [{ x: k, y: k, label: `${name} point` }],
    }))
    render(<ScatterChart {...props} series={series} />)
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['A', 'B', 'C'])
    expect(document.querySelectorAll('[data-point]')).toHaveLength(3)
    await userEvent.hover(point('B point'))
    expect(tooltip()).toHaveTextContent(/B point\s*B\s*First reply/)
    expect(tooltip()!.querySelector('span')!.getAttribute('style')).toContain('--color-series-2')
  })

  it('falls back to x and y without titles, and takes its own tooltip', async () => {
    const { rerender } = render(
      <ScatterChart {...props} x={{ ticks: [0, 8] }} y={{ ticks: [60, 100] }} />,
    )
    await userEvent.hover(point('Claims'))
    expect(tooltip()).toHaveTextContent(/x\s*4\s*y\s*80/)
    rerender(<ScatterChart {...props} describe={(p, s) => `${s.name}: ${p.label}`} />)
    expect(tooltip()).toHaveTextContent('Teams: Claims')
  })

  it('puts a point in the middle of an axis with no length, and draws nothing to step through when empty', async () => {
    const { rerender } = render(<ScatterChart {...props} x={{ ticks: [4] }} y={{ ticks: [] }} />)
    expect(point('Claims').style.left).toBe('50%')
    rerender(<ScatterChart {...props} series={[]} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(tooltip()).toBeNull()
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

describe('ScatterChart axis labels', () => {
  afterEach(() => vi.restoreAllMocks())
  const plot = () => screen.getByRole('group', { name: props.label })
  const foot = () => document.querySelector<HTMLElement>('[data-chart] > div.h-4')!
  /** Every label probe laid out `probe` wide, and the x labels' row `row` wide. */
  const laidOut = (probe: number, row = 0) =>
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      if (this.classList.contains('invisible')) return rect(probe, 11)
      return this.classList.contains('h-4') ? rect(row, 16) : rect(0, 0)
    })

  /** The chart with no y title, so its labels are the whole of the left. */
  const untitled = { ...props, y: { ticks: [60, 80, 100], format: (v: number) => `${v}%` } }

  it('insets the plot 40px on the left and 12px on the right for short labels', () => {
    render(<ScatterChart {...untitled} />)
    expect(plot()).toHaveStyle({ left: '40px', right: '12px' })
    expect(foot()).toHaveStyle({ marginLeft: '40px', marginRight: '12px' })
    expect(screen.getByText('100%')).toHaveStyle({ left: '0px', width: '34px' })
  })

  it('makes room for a wide y label, and for half the widest x label at each end', () => {
    laidOut(60)
    render(<ScatterChart {...untitled} />)
    // The widest label and the 6px gap before the plot.
    expect(plot()).toHaveStyle({ left: '66px', right: '30px' })
    expect(foot()).toHaveStyle({ marginLeft: '66px', marginRight: '30px' })
    expect(screen.getByText('100%')).toHaveStyle({ width: '60px' })
    expect(screen.getByText('First reply (hours)')).toHaveStyle({ marginLeft: '66px' })
  })

  it('moves the y labels and the plot right by the title’s room, and keeps them clear of it', () => {
    laidOut(60)
    render(<ScatterChart {...props} />)
    expect(plot()).toHaveStyle({ left: '86px' })
    expect(foot()).toHaveStyle({ marginLeft: '86px' })
    // The labels start where the title ends, and end 6px before the plot.
    expect(screen.getByText('100%')).toHaveStyle({ left: '20px', width: '60px' })
  })

  it('keeps room over the plot for the top label when no key stands there', () => {
    const root = () => document.querySelector('[data-chart]')
    const { rerender } = render(<ScatterChart {...untitled} />)
    expect(root()).toHaveClass('pt-2')
    // The y title stands beside the plot, not over it.
    rerender(<ScatterChart {...props} />)
    expect(root()).toHaveClass('pt-2')
    // A key's gap is room enough.
    rerender(
      <ScatterChart
        {...props}
        series={[props.series[0], { name: 'Others', points: [{ x: 2, y: 70 }] }]}
      />,
    )
    expect(root()).not.toHaveClass('pt-2')
  })

  it('thins its x labels when the widest would run into the next', () => {
    // 40px labels on ticks 30px apart, 8px of room beside each: every other one.
    laidOut(40, 60)
    render(<ScatterChart {...props} />)
    expect(screen.queryByText('4')).toBeNull()
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getByText('8')).toBeInTheDocument()
  })

  it('writes every x label until it has been laid out', () => {
    render(<ScatterChart {...props} />)
    for (const text of ['0', '4', '8']) expect(screen.getByText(text)).toBeInTheDocument()
  })
})

describe('ScatterChart filling its parent', () => {
  it('grows its plot into the parent; every point is placed in shares of it', () => {
    const { container } = render(<ScatterChart {...props} height="fill" />)
    expect(container.querySelector('[data-chart]')).toHaveClass('h-full')
    const plot = screen.getByRole('group', { name: props.label }).parentElement!
    expect(plot).toHaveClass('flex-1', 'min-h-24')
    expect(plot).not.toHaveAttribute('style')
  })
})

describe('ScatterChart when its points change under a tooltip', () => {
  it('does not bring the tooltip back when the points return', async () => {
    const { rerender } = render(<ScatterChart {...props} />)
    screen.getByRole('group', { name: props.label }).focus()
    await userEvent.keyboard('{End}')
    const [team] = props.series
    rerender(<ScatterChart {...props} series={[{ ...team, points: team.points.slice(0, 2) }]} />)
    rerender(<ScatterChart {...props} />)
    expect(tooltip()).toBeNull()
  })
})

describe('ScatterChart with awkward data', () => {
  it('leaves out a point that has no place on an axis', () => {
    render(
      <ScatterChart
        {...props}
        series={[
          {
            name: 'Teams',
            points: [
              { x: 4, y: 80 },
              { x: Number.NaN, y: 80 },
            ],
          },
        ]}
      />,
    )
    expect(document.querySelectorAll('[data-point]')).toHaveLength(1)
  })

  it('writes ticks two decimals would round away', () => {
    render(<ScatterChart {...props} x={{ ticks: [0, 0.001, 0.002] }} />)
    expect(screen.getByText('0.001')).toBeInTheDocument()
  })

  it('drops the ring about each dot once there are too many to stand apart', () => {
    const points = Array.from({ length: 301 }, (_, i) => ({ x: i % 8, y: 60 + (i % 40) }))
    render(<ScatterChart {...props} series={[{ name: 'Teams', points }]} />)
    expect(document.querySelector('[data-point] > span')).not.toHaveClass('ring-2')
  })
})
