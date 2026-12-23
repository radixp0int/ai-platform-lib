import { act, fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stepThrough, useChartTooltip } from '../../hooks/useChartTooltip'
import { UiSizeProvider } from '../../lib/uiSize'
import { ChartEmpty, ChartLive } from './chart-empty'
import { ChartKey } from './chart-key'
import { LabelProbe } from './label-probe'
import { flushPitch, labelled, labelStep, useLabelStep } from './label-step'
import { OTHER_COLOR, SERIES_COLORS, seriesColor } from './palette'
import { drawnHeight, useCompact } from './size'
import { Swatch } from './swatch'
import { TipRow, TipTitle } from './tip-row'
import { useBox } from './use-box'

describe('series colours', () => {
  it('are ten, in order, each a theme token, then the grey of Other', () => {
    expect(SERIES_COLORS).toHaveLength(10)
    expect(SERIES_COLORS.map((_, k) => seriesColor(k))).toEqual(
      SERIES_COLORS.map((_, k) => `var(--color-series-${k + 1})`),
    )
    expect(seriesColor(10)).toBe(OTHER_COLOR)
  })
})

describe('Swatch', () => {
  it('draws a block in the accent by default, and in a colour it is given', () => {
    const { container, rerender } = render(<Swatch />)
    expect(container.firstChild).toHaveClass('bg-accent', 'size-2.5')
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    rerender(<Swatch color="red" shape="diamond" size="sm" />)
    expect(container.firstChild).toHaveClass('rotate-45', 'size-[7px]')
    expect(container.firstChild).not.toHaveClass('bg-accent')
    expect(container.firstChild).toHaveAttribute('style', expect.stringContaining('red'))
  })

  it('draws a line in its dash', () => {
    const { container } = render(<Swatch shape="line" dash="dotted" color="green" />)
    expect(container.querySelector('svg')).toHaveAttribute('style', 'color: green;')
    expect(container.querySelector('path')).toHaveAttribute('stroke-dasharray', '1.5 4')
  })
})

describe('ChartKey', () => {
  it('names each series beside its mark', () => {
    render(
      <ChartKey
        items={[
          { name: 'Chat', color: 'blue' },
          { name: 'Target', shape: 'line', dash: 'dashed' },
        ]}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items.map((li) => li.textContent)).toEqual(['Chat', 'Target'])
    expect(items[1].querySelector('path')).toHaveAttribute('stroke-dasharray', '7 4')
  })
})

describe('TipRow', () => {
  it('writes a name, its mark and its value; strong for a total', () => {
    const { container } = render(
      <>
        <TipTitle>Dec 3</TipTitle>
        <TipRow name="Chat" value="110" swatch={{ color: 'blue' }} />
        <TipRow strong name="Total" value="201" />
      </>,
    )
    expect(container).toHaveTextContent('Dec 3Chat110Total201')
    const [, chat, total] = container.children
    expect(chat.querySelector('[aria-hidden]')).toHaveAttribute(
      'style',
      expect.stringContaining('blue'),
    )
    expect(total).toHaveClass('font-bold')
    expect(total.querySelector('[aria-hidden]')).toBeNull()
  })
})

describe('ChartEmpty and ChartLive', () => {
  it('keeps the chart’s name and height, and says there is nothing to show', () => {
    render(<ChartEmpty label="Tickets" height={200} />)
    const empty = screen.getByRole('group', { name: 'Tickets' })
    expect(empty).toHaveTextContent('No data to show')
    expect(empty).toHaveStyle({ minHeight: '200px' })
  })

  it('takes its own words', () => {
    render(<ChartEmpty label="Tickets">Nothing yet</ChartEmpty>)
    expect(screen.getByRole('group')).toHaveTextContent('Nothing yet')
  })

  it('speaks what it holds, politely and whole', () => {
    render(<ChartLive>Chat 110</ChartLive>)
    const live = screen.getByText('Chat 110')
    expect(live).toHaveAttribute('aria-live', 'polite')
    expect(live).toHaveAttribute('aria-atomic', 'true')
  })
})

describe('stepThrough', () => {
  it('steps on and back, jumps to the ends, and starts from either end', () => {
    const step = stepThrough(3)
    expect(step('ArrowRight', null)).toBe(0)
    expect(step('ArrowDown', 0)).toBe(1)
    expect(step('ArrowRight', 2)).toBe(2)
    expect(step('ArrowLeft', null)).toBe(2)
    expect(step('ArrowUp', 2)).toBe(1)
    expect(step('ArrowLeft', 0)).toBe(0)
    expect(step('Home', 2)).toBe(0)
    expect(step('End', 0)).toBe(2)
    expect(step('Enter', 1)).toBeNull()
  })

  it('leaves up and down alone when told, and does nothing with nothing to step through', () => {
    expect(stepThrough(3, { vertical: false })('ArrowDown', 0)).toBeNull()
    expect(stepThrough(0)('ArrowRight', null)).toBeNull()
  })
})

describe('label steps', () => {
  it('label every mark a step apart, and always the last', () => {
    const shown = (n: number, step: number) =>
      Array.from({ length: n }, (_, c) => c).filter((c) => labelled(c, n, step))
    expect(shown(5, 1)).toEqual([0, 1, 2, 3, 4])
    expect(shown(12, 3)).toEqual([0, 3, 6, 11])
    expect(shown(13, 3)).toEqual([0, 3, 6, 9, 12])
  })

  it('go one apart when the widest label fits its mark, more when it does not', () => {
    expect(labelStep(30, 48)).toBe(1)
    // 30 and 8 of room needs three 18-pixel marks.
    expect(labelStep(30, 18)).toBe(3)
  })

  it('count a pitch for less when the last is set flush and hangs back over its marks', () => {
    // A label that fits its mark hangs back over nothing: the pitch is the pitch.
    expect(flushPitch(48, 46, 30)).toBe(48)
    // 40 wide on a 12-pixel mark hangs back 14px: 48 of room becomes 62 against a 14-pixel pitch.
    expect(flushPitch(14, 12, 40)).toBeCloseTo((14 * 48) / 62)
    expect(labelStep(40, flushPitch(14, 12, 40))).toBe(5)
    expect(labelStep(40, 14)).toBe(4)
  })

  it('are measured off the longest label, drawn out of sight', () => {
    const { container } = render(<LabelProbe labels={['Mon', 'Wednesday', 'Fri']} />)
    expect(container.firstChild).toHaveAttribute('data-label', 'Wednesday')
    expect(container.firstChild).toHaveClass('invisible', 'absolute')
    expect(container.firstChild).toHaveTextContent('')
  })
})

describe('filling a parent', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('draws at the height given, or filling, at the height measured once it is', () => {
    expect(drawnHeight(200, 0, 160)).toBe(200)
    expect(drawnHeight('fill', 0, 160)).toBe(160)
    expect(drawnHeight('fill', 312, 160)).toBe(312)
  })

  it('leaves an empty chart its parent’s height, never less than 96px', () => {
    render(<ChartEmpty label="Tickets" height="fill" />)
    const empty = screen.getByRole('group', { name: 'Tickets' })
    expect(empty).toHaveClass('h-full', 'min-h-24')
    expect(empty).not.toHaveAttribute('style')
  })

  it('measures a box, and again when it is resized', () => {
    let size = { width: 120, height: 80 }
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () => ({ ...size, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} }) as DOMRect,
    )
    let resize = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    function Measured({ on = true }: { on?: boolean }) {
      const [ref, box] = useBox<HTMLDivElement>(on)
      return <div ref={ref}>{`${box.width}×${box.height}`}</div>
    }
    const { rerender } = render(<Measured />)
    expect(screen.getByText('120×80')).toBeInTheDocument()
    size = { width: 300, height: 210 }
    act(() => resize())
    expect(screen.getByText('300×210')).toBeInTheDocument()
    rerender(<Measured on={false} />)
    expect(screen.getByText('300×210')).toBeInTheDocument()
  })

  it('measures a box that is drawn only later, as an empty chart’s plot is', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 120,
      height: 80,
    } as DOMRect)
    function Measured({ drawn }: { drawn: boolean }) {
      const [ref, box] = useBox<HTMLDivElement>()
      return drawn ? <div ref={ref}>{`${box.width}×${box.height}`}</div> : <p>No data</p>
    }
    const { rerender } = render(<Measured drawn={false} />)
    rerender(<Measured drawn />)
    expect(screen.getByText('120×80')).toBeInTheDocument()
    // And again after it has gone and come back.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 300,
      height: 80,
    } as DOMRect)
    rerender(<Measured drawn={false} />)
    rerender(<Measured drawn />)
    expect(screen.getByText('300×80')).toBeInTheDocument()
  })

  it('fits labels to a box that is drawn only later', () => {
    // Every label measures 60px against 10px a mark, so only one in seven fits.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 60 } as DOMRect)
    function Labels({ drawn }: { drawn: boolean }) {
      const box = useRef<HTMLDivElement>(null)
      const probe = useRef<HTMLSpanElement>(null)
      const step = useLabelStep(box, probe, 30, () => 10, 1)
      return drawn ? (
        <div ref={box}>
          <span ref={probe}>{`step ${step}`}</span>
        </div>
      ) : (
        <p>No data</p>
      )
    }
    const { rerender } = render(<Labels drawn={false} />)
    rerender(<Labels drawn />)
    expect(screen.getByText('step 7')).toBeInTheDocument()
  })

  it('stays 0 by 0 where nothing can measure', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    function Measured() {
      const [ref, box] = useBox<HTMLDivElement>()
      return <div ref={ref}>{`${box.width}×${box.height}`}</div>
    }
    render(<Measured />)
    expect(screen.getByText('0×0')).toBeInTheDocument()
  })
})

describe('a tooltip by touch', () => {
  // Two marks and a tooltip on the one under the cursor, as every chart draws them.
  function Marks() {
    const { cursor, bounds, hover } = useChartTooltip(stepThrough(2), (k) => k < 2)
    return (
      <div>
        <div ref={bounds}>
          {['A', 'B'].map((name, k) => (
            <span key={name} data-mark={name} {...hover(k)}>
              {name}
            </span>
          ))}
          {cursor && <output>{`${['A', 'B'][cursor.at]} by ${cursor.by}`}</output>}
        </div>
        <p>Elsewhere</p>
      </div>
    )
  }
  const mark = (name: string) => document.querySelector(`[data-mark="${name}"]`)!

  it('stays when the finger lifts, moves with the next tap, and goes on a tap outside', () => {
    render(<Marks />)
    fireEvent.pointerEnter(mark('A'), { pointerType: 'touch' })
    fireEvent.pointerLeave(mark('A'), { pointerType: 'touch' })
    expect(screen.getByRole('status')).toHaveTextContent('A by touch')
    fireEvent.pointerEnter(mark('B'), { pointerType: 'touch' })
    fireEvent.pointerDown(mark('B'), { pointerType: 'touch' })
    expect(screen.getByRole('status')).toHaveTextContent('B by touch')
    fireEvent.pointerDown(screen.getByText('Elsewhere'), { pointerType: 'touch' })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('still goes when a mouse leaves, and a click outside leaves no tooltip to put away', () => {
    render(<Marks />)
    fireEvent.pointerEnter(mark('A'), { pointerType: 'mouse' })
    expect(screen.getByRole('status')).toHaveTextContent('A by pointer')
    fireEvent.pointerLeave(mark('A'), { pointerType: 'mouse' })
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('compact', () => {
  function Shows({ width }: { width: number }) {
    return <span>{useCompact(width) ? 'compact' : 'full'}</span>
  }

  it('is a chart under 24rem, and any chart in a compact UI', () => {
    const { rerender } = render(<Shows width={500} />)
    expect(screen.getByText('full')).toBeInTheDocument()
    rerender(<Shows width={383} />)
    expect(screen.getByText('compact')).toBeInTheDocument()
    // Not yet measured: full, until it is.
    rerender(<Shows width={0} />)
    expect(screen.getByText('full')).toBeInTheDocument()
    rerender(
      <UiSizeProvider value="compact">
        <Shows width={900} />
      </UiSizeProvider>,
    )
    expect(screen.getByText('compact')).toBeInTheDocument()
  })

  it('sets a key closer, in 11px text', () => {
    const { container, rerender } = render(<ChartKey items={[{ name: 'Chat' }]} />)
    expect(container.firstChild).toHaveClass('gap-x-4', 'text-xs')
    rerender(<ChartKey items={[{ name: 'Chat' }]} compact />)
    expect(container.firstChild).toHaveClass('gap-x-3', 'text-label')
  })
})

describe('LabelProbe with letters of unlike width', () => {
  it('measures the label that draws widest, not the one with the most letters', () => {
    const { container } = render(<LabelProbe labels={['iiiiiiiiiiii', 'WWWWWWWW']} />)
    expect(container.firstChild).toHaveAttribute('data-label', 'WWWWWWWW')
  })
})
