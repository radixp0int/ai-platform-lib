import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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

  it('keeps the axis titles clear of the tick labels beside them', () => {
    render(<ScatterChart {...props} />)
    // The top tick's label stands half its height over the plot: the title takes more room.
    expect(screen.getByText('Satisfaction')).toHaveClass('mb-2')
    expect(screen.getByText('First reply (hours)')).toHaveClass('mt-1')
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

describe('ScatterChart filling its parent', () => {
  it('grows its plot into the parent; every point is placed in shares of it', () => {
    const { container } = render(<ScatterChart {...props} height="fill" />)
    expect(container.querySelector('[data-chart]')).toHaveClass('h-full')
    const plot = screen.getByRole('group', { name: props.label }).parentElement!
    expect(plot).toHaveClass('flex-1', 'min-h-24')
    expect(plot).not.toHaveAttribute('style')
  })
})
