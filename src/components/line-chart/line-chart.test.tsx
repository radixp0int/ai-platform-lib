import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LineChart } from './line-chart'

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
    const svg = screen.getByRole('img', { name: 'Requests' }),
      plot = svg.parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 100, width: 600 } as DOMRect)
    for (const [clientX, day, value] of [
      [50, 'Day 1', '0 requests'],
      [400, 'Day 7', '6 requests'],
      [800, 'Day 12', '11 requests'],
    ] as const) {
      fireEvent.pointerMove(plot, { clientX })
      expect(within(screen.getByRole('status')).getByText(day)).toBeInTheDocument()
      expect(within(screen.getByRole('status')).getByText(value)).toBeInTheDocument()
    }
    fireEvent.pointerLeave(plot)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(svg.querySelectorAll('[data-series]')).toHaveLength(2)
    expect(screen.queryByText('Day 2')).not.toBeInTheDocument()
  })
  it('centers a single data point and handles empty series', () => {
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
    expect(screen.getByRole('img').querySelector('[data-series]')).toHaveAttribute(
      'd',
      'M300.0,111.2',
    )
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
    expect(screen.getByRole('img', { name: 'Empty' }).children).toHaveLength(0)
  })
})
