import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SplitBar } from './split-bar'

const PARTS = [
  { label: 'Helpful', value: 750 },
  { label: 'Not helpful', value: 250, tone: 'soft' as const },
  { label: 'Unrated', value: 1000, tone: 'rest' as const },
]

const part = (container: HTMLElement, label: string) =>
  container.querySelector(`[data-part="${label}"]`) as HTMLElement

describe('SplitBar', () => {
  it('is a picture named by its figures, lower-cased', () => {
    render(<SplitBar parts={PARTS} />)
    expect(
      screen.getByRole('img', { name: '750 helpful, 250 not helpful, 1,000 unrated' }),
    ).toBeInTheDocument()
  })

  it('sizes each part by its share of the whole', () => {
    const { container } = render(<SplitBar parts={PARTS} />)
    expect(part(container, 'Helpful')).toHaveStyle({ width: '37.5%' })
    expect(part(container, 'Not helpful')).toHaveStyle({ width: '12.5%' })
    expect(part(container, 'Unrated')).toHaveStyle({ width: '50%' })
  })

  it('keeps a sliver visible with `min`', () => {
    const { container } = render(
      <SplitBar
        parts={[
          { label: 'Big', value: 999 },
          { label: 'Tiny', value: 1, min: 4 },
        ]}
      />,
    )
    expect(part(container, 'Tiny')).toHaveStyle({ width: '4%' })
  })

  it('shows an empty track and says so when every part is zero, or there are none', () => {
    const { container, rerender } = render(<SplitBar parts={[{ label: 'None', value: 0 }]} />)
    expect(part(container, 'None')).toBeNull()
    expect(container.querySelector('[data-empty]')).toHaveTextContent('No data to show')
    rerender(<SplitBar parts={[]} empty="Nothing rated yet" />)
    expect(container.querySelector('[data-empty]')).toHaveTextContent('Nothing rated yet')
  })

  it('tones the bar and its key alike', () => {
    const { container } = render(<SplitBar parts={PARTS} />)
    expect(part(container, 'Helpful')).toHaveClass('bg-accent')
    expect(part(container, 'Not helpful')).toHaveClass('bg-accent/45')
    expect(part(container, 'Unrated')).toHaveClass('bg-series-other')
    const keys = [...container.querySelectorAll('li > span')]
    expect(keys.map((k) => k.className)).toEqual([
      expect.stringContaining('bg-accent'),
      expect.stringContaining('bg-accent/45'),
      expect.stringContaining('bg-series-other'),
    ])
  })

  it('writes each figure in its key, however it is told to', () => {
    render(<SplitBar parts={PARTS} format={(n) => `${n} q`} />)
    expect(screen.getByText('750 q')).toBeInTheDocument()
    expect(screen.getByRole('img')).toHaveAttribute(
      'aria-label',
      '750 q helpful, 250 q not helpful, 1000 q unrated',
    )
  })

  it('takes a class', () => {
    const { container } = render(<SplitBar parts={PARTS} className="mine" />)
    expect(container.firstElementChild).toHaveClass('mine')
  })
})

describe('SplitBar with awkward parts', () => {
  it('draws the others when one value is not a number', () => {
    const { container } = render(
      <SplitBar
        parts={[
          { label: 'Good', value: 30 },
          { label: 'Lost', value: Number.NaN },
          { label: 'Bad', value: 10 },
        ]}
      />,
    )
    expect(part(container, 'Good')).toHaveStyle({ width: '75%' })
    expect(part(container, 'Lost')).toHaveStyle({ width: '0%' })
  })

  it('fills the bar with parts that add up to less than one', () => {
    const { container } = render(
      <SplitBar
        parts={[
          { label: 'A', value: 0.1 },
          { label: 'B', value: 0.3 },
        ]}
      />,
    )
    expect(part(container, 'A')).toHaveStyle({ width: '25%' })
  })

  it('closes the gaps when there are too many parts to afford them', () => {
    const parts = Array.from({ length: 41 }, (_, i) => ({ label: `P${i}`, value: 1 }))
    render(<SplitBar parts={parts} />)
    expect(screen.getByRole('img')).not.toHaveClass('gap-[2px]')
  })
})
