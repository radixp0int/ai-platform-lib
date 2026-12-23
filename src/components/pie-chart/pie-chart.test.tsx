import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PieChart } from './pie-chart'
import { pieSlices } from './slices'

const CHANNELS = [
  { name: 'Phone', value: 23 },
  { name: 'Email', value: 46 },
  { name: 'Chat', value: 31 },
]
const EIGHT = [342, 261, 188, 120, 64, 31, 12, 4].map((value, k) => ({ name: `S${k}`, value }))

const slice = (name: string) => document.querySelector(`[data-slice="${name}"]`)!
const key = () => [...screen.getByRole('list').querySelectorAll('li')].map((li) => li.textContent)

describe('pieSlices', () => {
  it('puts the largest first, each in the next series colour', () => {
    expect(pieSlices(CHANNELS, 'Other')).toEqual([
      { name: 'Email', value: 46, color: 'var(--color-series-1)' },
      { name: 'Chat', value: 31, color: 'var(--color-series-2)' },
      { name: 'Phone', value: 23, color: 'var(--color-series-3)' },
    ])
  })

  it('folds the smallest past six into one grey Other, last', () => {
    const drawn = pieSlices(EIGHT, 'Other')
    expect(drawn.map((s) => s.name)).toEqual(['S0', 'S1', 'S2', 'S3', 'S4', 'Other'])
    expect(drawn[5]).toMatchObject({
      value: 47,
      folded: [{ name: 'S5' }, { name: 'S6' }, { name: 'S7' }],
    })
    expect(drawn[5].color).toBe('var(--color-series-other)')
  })

  it('folds a slice already named Other into the one Other', () => {
    const drawn = pieSlices([{ name: 'Other', value: 500 }, ...EIGHT], 'Other')
    expect(drawn.map((s) => s.name)).toEqual(['S0', 'S1', 'S2', 'S3', 'S4', 'Other'])
    expect(drawn[5]).toMatchObject({
      value: 547,
      folded: [{ name: 'Other' }, { name: 'S5' }, { name: 'S6' }, { name: 'S7' }],
    })
  })

  it('keeps exactly six, and leaves out what is zero or less', () => {
    expect(pieSlices(EIGHT.slice(0, 6), 'Other')).toHaveLength(6)
    expect(
      pieSlices(
        [
          { name: 'A', value: 0 },
          { name: 'B', value: -2 },
          { name: 'C', value: 1 },
        ],
        'Other',
      ),
    ).toHaveLength(1)
  })
})

describe('PieChart', () => {
  it('is a chart named by its label, a slice a part, with a key of amounts and shares', () => {
    render(<PieChart label="Tickets by channel" slices={CHANNELS} />)
    expect(screen.getByRole('group', { name: 'Tickets by channel' })).toBeInTheDocument()
    expect(document.querySelectorAll('[data-slice]')).toHaveLength(3)
    expect(key()).toEqual(['Email4646%', 'Chat3131%', 'Phone2323%'])
  })

  it('starts at the top and goes clockwise', () => {
    render(<PieChart label="Tickets by channel" slices={CHANNELS} />)
    expect(slice('Email').getAttribute('d')).toMatch(/^M0,0 L0\.0000,-1\.0000 /)
  })

  it('draws a whole as a full ring, with no gap to show', () => {
    render(<PieChart label="One" slices={[{ name: 'Email', value: 4 }]} donut />)
    const d = slice('Email').getAttribute('d')!
    expect(d.match(/A/g)).toHaveLength(4)
    expect(document.querySelectorAll('mask path')).toHaveLength(0)
  })

  it('writes a donut’s total in the middle', () => {
    render(<PieChart label="Tickets" slices={CHANNELS} donut labels={{ total: 'All' }} />)
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(screen.getByText('All')).toBeInTheDocument()
  })

  it('describes the slice under the pointer, with its unit and share, and dims the rest', async () => {
    render(<PieChart label="Tickets" slices={CHANNELS} unit="tickets" />)
    await userEvent.hover(slice('Chat'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(/Chat\s*31 tickets · 31%/)
    expect(slice('Email')).toHaveAttribute('opacity', '0.35')
    expect(slice('Chat')).toHaveAttribute('opacity', '1')
  })

  it('names what Other holds', async () => {
    render(<PieChart label="Sources" slices={EIGHT} />)
    await userEvent.hover(slice('Other'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent('S5, S6, S7')
  })

  it('steps through the slices from the keyboard and says each aloud', async () => {
    render(<PieChart label="Tickets" slices={CHANNELS} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.querySelector('[aria-live]')).toHaveTextContent('Email')
    await userEvent.keyboard('{ArrowRight}{End}')
    expect(document.querySelector('[aria-live]')).toHaveTextContent('Phone')
    await userEvent.keyboard('{Home}')
    expect(document.querySelector('[aria-live]')).toHaveTextContent('Email')
    await userEvent.keyboard('{ArrowLeft}')
    expect(document.querySelector('[aria-live]')).toHaveTextContent('Email')
    await userEvent.keyboard('{Escape}')
    expect(document.querySelector('[data-tooltip]')).toBeNull()
  })

  it('starts from the last slice going back', async () => {
    render(<PieChart label="Tickets" slices={CHANNELS} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(document.querySelector('[aria-live]')).toHaveTextContent('Phone')
  })

  it('draws nothing to step through when there is nothing to split', async () => {
    render(<PieChart label="Nothing" slices={[]} />)
    screen.getByRole('group').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(document.querySelector('[data-tooltip]')).toBeNull()
  })

  it('cuts a gap from the middle out along each slice’s first edge, showing what is behind', () => {
    render(<PieChart label="Tickets" slices={CHANNELS} />)
    const cuts = [...document.querySelectorAll('mask path')].map((p) => p.getAttribute('d'))
    expect(cuts).toHaveLength(3)
    expect(cuts[0]).toBe('M0,0 L0.0000,-1.0400')
    const id = document.querySelector('mask')!.id
    expect(id).toMatch(/^gap-[\w-]+$/)
    expect(slice('Email').parentElement).toHaveAttribute('mask', `url(#${id})`)
  })

  it('shows an empty state, in its own words, when nothing is above zero', () => {
    render(<PieChart label="Tickets" slices={[{ name: 'Email', value: 0 }]} empty="None yet" />)
    expect(screen.getByRole('group', { name: 'Tickets' })).toHaveTextContent('None yet')
    expect(document.querySelector('[data-slice]')).toBeNull()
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

describe('PieChart filling its parent', () => {
  afterEach(() => vi.restoreAllMocks())

  it('draws the biggest pie the box beside its key holds', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      return this.classList.contains('place-items-center') ? rect(200, 150) : rect(0, 0)
    })
    render(<PieChart label="Tickets" slices={CHANNELS} size="fill" />)
    const pie = screen.getByRole('group', { name: 'Tickets' })
    expect(pie).toHaveStyle({ width: '150px', height: '150px' })
    // A narrow box puts the key under the pie: the box is the container it asks.
    expect(pie.closest('.\\@container')).toHaveClass('h-full')
  })

  it('draws at its usual size until it has been laid out', () => {
    render(<PieChart label="Tickets" slices={CHANNELS} size="fill" />)
    expect(screen.getByRole('group', { name: 'Tickets' })).toHaveStyle({ width: '168px' })
  })

  it('leaves an empty pie its parent’s height', () => {
    render(<PieChart label="Tickets" slices={[]} size="fill" />)
    expect(screen.getByRole('group', { name: 'Tickets' })).toHaveClass('h-full')
  })
})

describe('PieChart when its slices change under a tooltip', () => {
  it('puts the tooltip away when its slice is gone', async () => {
    const { rerender } = render(<PieChart label="Channels" slices={CHANNELS} />)
    screen.getByRole('group', { name: 'Channels' }).focus()
    await userEvent.keyboard('{End}')
    rerender(<PieChart label="Channels" slices={CHANNELS.slice(0, 2)} />)
    expect(document.querySelector('[data-tooltip]')).toBeNull()
    expect(document.querySelector('[aria-live]')).toBeEmptyDOMElement()
  })
})

describe('PieChart with many or large values', () => {
  const many = Array.from({ length: 20 }, (_, k) => ({ name: `P${k}`, value: 100 - k }))

  it('names five of what Other holds, and counts the rest', async () => {
    render(<PieChart label="Parts" slices={many} />)
    await userEvent.hover(slice('Other'))
    expect(document.querySelector('[data-tooltip]')).toHaveTextContent(
      'P5, P6, P7, P8, P9, +10 more',
    )
  })

  it('never rounds a part up to the whole while there is another', () => {
    render(
      <PieChart
        label="Runs"
        slices={[
          { name: 'Passed', value: 996 },
          { name: 'Failed', value: 4 },
        ]}
      />,
    )
    expect(key().join(' ')).toContain('>99%')
    expect(key().join(' ')).not.toContain('100%')
  })

  it('writes a total too long for the hole smaller, then short', () => {
    const total = (value: number) => {
      const view = render(<PieChart donut label="Spend" slices={[{ name: 'All', value }]} />)
      const span = screen.getByText('Total').previousElementSibling!
      const found = [span.textContent, span.className] as const
      view.unmount()
      return found
    }
    expect(total(1200)[1]).toContain('text-lg')
    expect(total(1_236_913_568)).toEqual(['1,236,913,568', expect.stringContaining('text-label')])
    expect(total(37_085_311_742_034)[0]).toBe('37.1T')
  })

  it('writes a total the host formats at the foot of the key when the hole cannot hold it', () => {
    render(
      <PieChart
        donut
        label="Spend"
        format={(v) => `US$ ${v.toLocaleString('en-US')}.00`}
        slices={[{ name: 'All', value: 10_536_043_054 }]}
      />,
    )
    expect(key().at(-1)).toBe('TotalUS$ 10,536,043,054.00')
  })
})
