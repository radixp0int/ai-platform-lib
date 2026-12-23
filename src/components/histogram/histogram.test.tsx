import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Histogram } from './histogram'

const plot = () => screen.getByRole('group', { name: 'Times' })
const tooltip = () => document.querySelector('[data-tooltip]')
/** A pointer over the foot of bin `j`, the plot measured as 300px by 100px. */
function point(j: number, bins = 3, clientY = 99) {
  const rect = { left: 0, width: 300, bottom: 100 } as DOMRect
  vi.spyOn(plot(), 'getBoundingClientRect').mockReturnValue(rect)
  fireEvent.pointerMove(plot(), { clientX: ((j + 0.5) / bins) * 300, clientY })
}

afterEach(() => vi.restoreAllMocks())

describe('Histogram', () => {
  it('reads a bin’s range, count and share, and calls an open last bin “or more”', () => {
    render(
      <Histogram
        label="Times"
        counts={[1, 6, 3]}
        binWidth={0.5}
        openEnded
        format={(v) => `${v} s`}
        labels={{ count: 'Answers' }}
      />,
    )
    point(1)
    expect(tooltip()).toHaveTextContent('0.5 s to 1 s')
    expect(tooltip()).toHaveTextContent('Answers6')
    expect(tooltip()).toHaveTextContent('Share60%')
    point(2)
    expect(tooltip()).toHaveTextContent('1 s or more')
    // The open end is named where the last bin begins, and nothing is written past it.
    expect(screen.getByText('1 s+')).toBeInTheDocument()
    expect(screen.queryByText('1.5 s')).not.toBeInTheDocument()
  })

  it('answers where a column is drawn, not in the room above it', () => {
    render(<Histogram label="Times" counts={[1, 40, 3]} binWidth={1} />)
    point(0, 3, 10)
    expect(tooltip()).toBeNull()
    point(0, 3, 90)
    expect(tooltip()).toHaveTextContent('0 to 1')
  })

  it('draws any number of bins as one path, and tells small ones apart', () => {
    const counts = Array.from({ length: 20_000 }, (_, i) => 1 + (i % 7))
    render(<Histogram label="Times" counts={counts} binWidth={0.001} />)
    expect(plot().querySelectorAll('path')).toHaveLength(1)
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    expect(tooltip()).toHaveTextContent('0.001 to 0.002')
  })

  it('writes bin edges with as many decimals as the width has', () => {
    render(<Histogram label="Times" counts={[1, 6, 3]} binWidth={0.125} />)
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    expect(tooltip()).toHaveTextContent('0.125 to 0.25')
  })

  it('names more than three marks in a key', () => {
    const marks = [1, 2, 3, 4].map((v) => ({ name: `P${v}`, value: v / 2 }))
    render(<Histogram label="Times" counts={[1, 6, 3]} binWidth={1} marks={marks} />)
    expect(screen.getByRole('list')).toHaveTextContent('P1 0.5P2 1P3 1.5P4 2')
  })

  it('steps through the bins with the keys and says each aloud', () => {
    render(<Histogram label="Times" counts={[1, 6, 3]} binWidth={1} />)
    fireEvent.keyDown(plot(), { key: 'End' })
    expect(tooltip()).toHaveTextContent('2 to 3')
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    expect(document.querySelector('[aria-live]')).toHaveTextContent('1 to 2')
    fireEvent.keyDown(plot(), { key: 'Escape' })
    expect(tooltip()).toBeNull()
  })

  it('rules the marks that fall on the axis, and says them', () => {
    render(
      <Histogram
        label="Times"
        counts={[1, 6, 3]}
        binWidth={1}
        marks={[
          { name: 'Median', value: 1.5 },
          { name: '95th', value: 2.7, dash: 'dashed' },
          { name: 'Limit', value: 9 },
        ]}
      />,
    )
    expect(document.querySelector('[data-mark="Median"]')).toHaveStyle({ left: '50%' })
    expect(document.querySelector('[data-mark="95th"]')).toHaveTextContent('95th 2.7')
    expect(document.querySelector('[data-mark="Limit"]')).toBeNull()
    expect(screen.getByText('Median 1.5, 95th 2.7, Limit 9')).toHaveClass('sr-only')
  })

  it('puts the tooltip away when its bin goes', () => {
    const { rerender } = render(<Histogram label="Times" counts={[1, 6, 3]} binWidth={1} />)
    fireEvent.keyDown(plot(), { key: 'End' })
    rerender(<Histogram label="Times" counts={[4, 2]} binWidth={1} />)
    expect(tooltip()).toBeNull()
  })

  it('says so when nothing was counted', () => {
    const { rerender } = render(<Histogram label="Times" counts={[]} binWidth={1} />)
    expect(plot()).toHaveTextContent('No data to show')
    rerender(<Histogram label="Times" counts={[0, 0]} binWidth={1} empty="No answers yet" />)
    expect(plot()).toHaveTextContent('No answers yet')
  })
})
