import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Meter } from './meter'

const bar = (container: HTMLElement) =>
  container.querySelector('[aria-hidden="true"] > span') as HTMLElement

describe('Meter', () => {
  it('says how much is used in words, with thousands separators', () => {
    render(<Meter value={1250} max={5000} />)
    expect(screen.getByText('1,250 of 5,000')).toBeInTheDocument()
  })

  it('draws the share as a bar a screen reader skips', () => {
    const { container } = render(<Meter value={25} max={100} />)
    expect(bar(container)).toHaveStyle({ width: '25%' })
    expect(bar(container).parentElement).toHaveAttribute('aria-hidden', 'true')
  })

  it('keeps the bar between empty and full', () => {
    const over = render(<Meter value={150} max={100} />)
    expect(bar(over.container)).toHaveStyle({ width: '100%' })
    const under = render(<Meter value={-5} max={100} />)
    expect(bar(under.container)).toHaveStyle({ width: '0%' })
  })

  it('has nothing to measure against when max is zero', () => {
    const { container } = render(<Meter value={3} max={0} note="Full" />)
    expect(bar(container)).toHaveStyle({ width: '0%' })
    expect(screen.queryByText(/Full/)).not.toBeInTheDocument()
  })

  it('writes the figures however it is told to', () => {
    render(<Meter value={3} max={4} format={(v, m) => `${v}/${m} seats`} />)
    expect(screen.getByText('3/4 seats')).toBeInTheDocument()
  })

  it('adds its note once nearly all is used, at 90% unless told another point', () => {
    const { rerender } = render(<Meter value={89} max={100} note="Nearly full" />)
    expect(screen.queryByText(/Nearly full/)).not.toBeInTheDocument()
    rerender(<Meter value={90} max={100} note="Nearly full" />)
    expect(screen.getByText(/Nearly full/)).toBeInTheDocument()
    rerender(<Meter value={50} max={100} note="Half way" warnAt={0.5} />)
    expect(screen.getByText(/Half way/)).toBeInTheDocument()
  })

  it('has no note to add when none is given', () => {
    render(<Meter value={100} max={100} />)
    expect(screen.getByText('100 of 100').children).toHaveLength(0)
  })

  it('takes a class', () => {
    const { container } = render(<Meter value={1} max={2} className="mine" />)
    expect(container.firstElementChild).toHaveClass('mine')
  })
})
