import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LineChart } from './line-chart'
import type { LineBrush, LineChartProps } from './types'

const PROPS: LineChartProps = {
  label: 'Response time',
  labels: ['Mon', 'Tue', 'Wed'],
  titles: ['Mon, 08:00', 'Tue, 08:00', 'Wed, 08:00'],
  series: [{ name: 'Median', values: [2, 3, 2] }],
  band: { name: '95th percentile', values: [5, 8, 6] },
  min: 0,
  max: 10,
  ticks: [0, 5, 10],
  format: (v) => `${v} s`,
}

afterEach(() => vi.restoreAllMocks())

/** The chart's drawing, inside the plot the keys and the pointer work on. */
const drawing = (name?: string) =>
  screen.getByRole('group', name ? { name } : undefined).querySelector('svg')!

/** The read-out as drawn. What the keys say aloud is a copy of it. */
const readout = () => document.querySelector<HTMLElement>('[data-tooltip]')!

describe('LineChart with a band', () => {
  it('shades from the line up to the band, and names both in a key and the read-out', () => {
    render(<LineChart {...PROPS} />)
    const band = document.querySelector('[data-band]')!
    // Along the band's top, then back along the line.
    expect(band.getAttribute('d')).toMatch(/^M0\.0,\S+ L300\.0,\S+ L600\.0,\S+ L600\.0,.+ Z$/)
    expect(screen.getByRole('list')).toHaveTextContent('MedianMedian to 95th percentile')
    const plot = drawing().parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 300 })
    const tip = within(readout())
    expect(tip.getByText('Tue, 08:00')).toBeInTheDocument()
    expect(tip.getByText('95th percentile')).toBeInTheDocument()
    expect(tip.getByText('8 s')).toBeInTheDocument()
  })

  it('skips the points the band has no value for', () => {
    render(<LineChart {...PROPS} band={{ name: 'Top', values: [5] }} />)
    expect(document.querySelector('[data-band]')!.getAttribute('d')).not.toContain('NaN')
  })
})

describe('LineChart with gaps', () => {
  const GAPPED = [1, 2, Number.NaN, 4, Number.NaN, 6, 7]
  const draw = (props: Partial<LineChartProps> = {}) =>
    render(
      <LineChart
        {...PROPS}
        labels={GAPPED.map((_, i) => `Day ${i}`)}
        titles={undefined}
        series={[{ name: 'Median', values: GAPPED }]}
        band={undefined}
        {...props}
      />,
    )
  const line = () => document.querySelector('[data-series]')!.getAttribute('d')!

  it('breaks the line at a missing value and carries on after it', () => {
    draw()
    // Three stretches, the middle one a dot, and the last reaching the end.
    expect(line().match(/M/g)).toHaveLength(3)
    expect(line()).toContain('h0')
    expect(line()).toContain('L600.0,')
    expect(line()).not.toContain('NaN')
  })

  it('breaks the band with it, and marks no missing last value', () => {
    draw({
      series: [{ name: 'Median', values: [...GAPPED, Number.NaN] }],
      labels: Array.from({ length: 8 }, (_, i) => `Day ${i}`),
      band: { name: 'Top', values: Array(8).fill(9) },
      endMarker: true,
    })
    expect(document.querySelector('[data-band]')!.getAttribute('d')!.match(/Z/g)).toHaveLength(3)
    expect(document.querySelector('[data-marker]')).toBeNull()
  })

  it('gives no total over a gap in every stacked series', () => {
    draw({ stacked: true })
    const plot = drawing().parentElement!
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 600 } as DOMRect)
    fireEvent.pointerMove(plot, { clientX: 200 })
    expect(readout()).toHaveTextContent('Day 2')
    expect(readout()).not.toHaveTextContent('Total')
  })

  it('breaks the overview strip at a gap too', () => {
    draw({ brush: { overview: GAPPED, window: [0, 1], onWindowChange: () => {} } })
    const path = document.querySelector('[data-brush] path')!.getAttribute('d')!
    expect(path.match(/M/g)).toHaveLength(3)
  })
})

describe('LineChart with a brush', () => {
  const draw = (brush: Partial<LineBrush> = {}, props: Partial<LineChartProps> = {}) => {
    const onWindowChange = vi.fn()
    render(
      <LineChart
        {...PROPS}
        {...props}
        brush={{ overview: [1, 4, 2, 6], window: [0.5, 0.75], onWindowChange, ...brush }}
      />,
    )
    return onWindowChange
  }
  // The test's pointers aren't real ones, so there is nothing to capture.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => {})
  })
  const slider = (name: string) => screen.getByRole('slider', { name })
  const last = (spy: ReturnType<typeof vi.fn>) =>
    (spy.mock.lastCall![0] as number[]).map((v) => Number(v.toFixed(3)))

  it('moves and resizes the window with the keys', () => {
    const change = draw()
    fireEvent.keyDown(slider('Range shown'), { key: 'ArrowLeft' })
    expect(last(change)).toEqual([0.49, 0.74])
    fireEvent.keyDown(slider('Range shown'), { key: 'End' })
    expect(last(change)).toEqual([0.75, 1])
    fireEvent.keyDown(slider('Start of range'), { key: 'PageDown' })
    expect(last(change)).toEqual([0.4, 0.75])
    fireEvent.keyDown(slider('End of range'), { key: 'Home' })
    expect(last(change)).toEqual([0.5, 0.51])
  })

  it('steps more finely under a narrow window', () => {
    const change = draw({ window: [0.5, 0.501], minWindow: 0.001 })
    fireEvent.keyDown(slider('Range shown'), { key: 'ArrowRight' })
    expect((change.mock.lastCall![0] as number[])[0]).toBeCloseTo(0.5001, 6)
  })

  it('keeps room between the handles to take a narrow window by', () => {
    draw({ window: [0.999, 1], minWindow: 0.001 })
    const left = (el: Element) => parseFloat((el as HTMLElement).style.left)
    const room = left(slider('End of range')) - left(slider('Start of range')) - 24
    expect(room).toBeGreaterThanOrEqual(16)
  })

  it('says each end as `formatPosition` writes it', () => {
    draw({ formatPosition: (v) => `day ${v * 100}` })
    expect(slider('Start of range')).toHaveAttribute('aria-valuetext', 'day 50')
    expect(slider('Range shown')).toHaveAttribute('aria-valuetext', 'day 50 to day 75')
  })

  it('follows a drag and tells of the new window when it is let go', () => {
    const change = draw()
    const strip = document.querySelector('[data-brush]')!
    vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 400 } as DOMRect)
    fireEvent.pointerDown(slider('Range shown'), { clientX: 250, button: 0 })
    fireEvent.pointerMove(strip, { clientX: 150 })
    expect(slider('Range shown')).toHaveAttribute('aria-valuenow', '25')
    expect(change).not.toHaveBeenCalled()
    fireEvent.pointerUp(strip)
    expect(change).toHaveBeenCalledOnce()
    expect(last(change)).toEqual([0.25, 0.5])
  })

  it('brings the window to a press on the bare strip', () => {
    const change = draw()
    const strip = document.querySelector('[data-brush]')!
    vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 400 } as DOMRect)
    fireEvent.pointerDown(strip, { clientX: 100, button: 0 })
    fireEvent.pointerUp(strip)
    expect(last(change)).toEqual([0.125, 0.375])
  })

  it('keeps the strip when the window has nothing in it, so there is a way back', () => {
    draw({}, { labels: [], series: [{ name: 'Median', values: [] }] })
    expect(screen.getByText('No data to show')).toBeInTheDocument()
    expect(slider('Range shown')).toBeInTheDocument()
  })
})
