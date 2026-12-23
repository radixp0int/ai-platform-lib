import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { UiSizeProvider } from '../../lib/uiSize'
import { Heatmap } from './heatmap'
import { formatNumber } from '../../lib/numbers'
import { extent, FLOOR, shade, strength } from './scale'

const ROWS = ['Mon', 'Tue']
const COLUMNS = ['08:00', '10:00', '12:00']
const VALUES = [
  [4, 10, null],
  [0, 6, 2],
]

const plot = () => screen.getByRole('group', { name: 'Tickets by hour' })
const cell = (row: string, column: string) =>
  document.querySelector<HTMLElement>(`[data-row="${row}"][data-column="${column}"]`)!
const tooltip = () => document.querySelector('[data-tooltip]')
const live = () => document.querySelector('[aria-live]')!

function draw(props: Partial<Parameters<typeof Heatmap>[0]> = {}) {
  return render(
    <Heatmap
      label="Tickets by hour"
      rows={ROWS}
      columns={COLUMNS}
      values={VALUES}
      unit="tickets"
      {...props}
    />,
  )
}

describe('Heatmap scale', () => {
  it('runs from the floor at the foot of the domain to solid at its top', () => {
    expect(strength(0, [0, 10])).toBe(FLOOR)
    expect(strength(10, [0, 10])).toBe(1)
    expect(strength(5, [0, 10])).toBeCloseTo(FLOOR + (1 - FLOOR) / 2)
  })

  it('holds at the nearer end outside the domain, and solid when the domain is one value', () => {
    expect(strength(-5, [0, 10])).toBe(FLOOR)
    expect(strength(50, [0, 10])).toBe(1)
    expect(strength(3, [3, 3])).toBe(1)
  })

  it('draws zero faintest when every value is zero', () => {
    expect(strength(0, extent([[0, 0], [0]]))).toBe(FLOOR)
  })

  it('takes the domain from the values, skipping the missing ones', () => {
    expect(extent(VALUES)).toEqual([0, 10])
    expect(extent([[null, null]])).toEqual([0, 1])
  })

  it('groups digits and thins the hue toward transparent', () => {
    expect(formatNumber(1234.5)).toMatch(/^1.234.5$/)
    expect(shade('red', 0.5)).toBe('color-mix(in oklab, red 50%, transparent)')
  })

  it('takes the ends of more cells than Math.min can be given at once', () => {
    expect(extent([Array.from({ length: 200_000 }, (_, i) => i)])).toEqual([0, 199_999])
  })
})

describe('Heatmap', () => {
  it('is a chart named by its label, a cell for every value', () => {
    draw()
    expect(plot()).toHaveAttribute('aria-roledescription', 'chart')
    expect(document.querySelectorAll('[data-row]')).toHaveLength(6)
    expect(cell('Tue', '10:00')).toHaveAttribute('data-value', '6')
  })

  it('shades a cell by its value and outlines one with no value', () => {
    draw()
    expect(cell('Mon', '10:00').className).not.toContain('border-dashed')
    expect(cell('Mon', '12:00').className).toContain('border-dashed')
    expect(cell('Mon', '12:00')).not.toHaveAttribute('data-value')
  })

  it('names the two ends of the scale, the top with its unit', () => {
    draw()
    const scale = document.querySelector('[data-scale]')!
    expect(scale).toHaveTextContent(/^0\s*10 tickets$/)
  })

  it('pins the scale to a domain when given one', () => {
    draw({ domain: [0, 100], unit: '%' })
    expect(document.querySelector('[data-scale]')).toHaveTextContent(/^0\s*100%$/)
  })

  it('leaves the scale out when told to', () => {
    draw({ legend: false })
    expect(document.querySelector('[data-scale]')).toBeNull()
  })

  it('writes the tooltip as the row and column, then the value', async () => {
    draw()
    await userEvent.hover(cell('Tue', '08:00'))
    expect(tooltip()).toHaveTextContent('Tue · 08:00')
    expect(tooltip()).toHaveTextContent('0 tickets')
    await userEvent.unhover(cell('Tue', '08:00'))
    expect(tooltip()).toBeNull()
  })

  it('says a missing cell has no data', async () => {
    draw({ labels: { noData: 'Not run' } })
    await userEvent.hover(cell('Mon', '12:00'))
    expect(tooltip()).toHaveTextContent('Not run')
  })

  it('opens the tooltip below a cell in the top half and above one in the bottom half', async () => {
    draw()
    await userEvent.hover(cell('Mon', '08:00'))
    expect(tooltip()!.className).toContain('top-full')
    await userEvent.hover(cell('Tue', '08:00'))
    expect(tooltip()!.className).toContain('bottom-full')
  })

  it('takes a tooltip of its own', async () => {
    draw({ describe: (r, c) => `${ROWS[r]} at ${COLUMNS[c]}` })
    await userEvent.hover(cell('Mon', '10:00'))
    expect(tooltip()).toHaveTextContent('Mon at 10:00')
  })

  it('steps through the cells with the arrow keys, and says each one', () => {
    draw()
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    expect(live()).toHaveTextContent(/Mon · 08:00\s*4 tickets/)
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    fireEvent.keyDown(plot(), { key: 'ArrowDown' })
    expect(live()).toHaveTextContent(/Tue · 10:00\s*6 tickets/)
    fireEvent.keyDown(plot(), { key: 'ArrowDown' })
    expect(live()).toHaveTextContent('Tue · 10:00')
    fireEvent.keyDown(plot(), { key: 'ArrowUp' })
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    expect(live()).toHaveTextContent('Mon · 08:00')
  })

  it('jumps to the ends of the row with Home and End', () => {
    draw()
    fireEvent.keyDown(plot(), { key: 'End' })
    expect(live()).toHaveTextContent(/Tue · 12:00\s*2 tickets/)
    fireEvent.keyDown(plot(), { key: 'Home' })
    expect(live()).toHaveTextContent('Tue · 08:00')
  })

  it('starts from the last cell going back, from the first going forward', () => {
    const { unmount } = draw()
    fireEvent.keyDown(plot(), { key: 'ArrowUp' })
    expect(live()).toHaveTextContent('Tue · 12:00')
    unmount()
    draw()
    fireEvent.keyDown(plot(), { key: 'ArrowDown' })
    expect(live()).toHaveTextContent('Mon · 08:00')
    fireEvent.keyDown(plot(), { key: 'Home' })
    expect(live()).toHaveTextContent('Mon · 08:00')
  })

  it('puts the tooltip away with Esc, and on leaving the plot', () => {
    draw()
    fireEvent.keyDown(plot(), { key: 'ArrowLeft' })
    expect(tooltip()).not.toBeNull()
    fireEvent.keyDown(plot(), { key: 'Escape' })
    expect(tooltip()).toBeNull()
    fireEvent.keyDown(plot(), { key: 'Escape' })
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    fireEvent.blur(plot())
    expect(tooltip()).toBeNull()
  })

  it('ignores other keys, and keys on an empty grid', () => {
    const { unmount } = draw()
    fireEvent.keyDown(plot(), { key: 'a' })
    expect(tooltip()).toBeNull()
    unmount()
    render(<Heatmap label="Tickets by hour" rows={[]} columns={[]} values={[]} />)
    fireEvent.keyDown(plot(), { key: 'ArrowRight' })
    expect(tooltip()).toBeNull()
  })

  it('writes every column label up to twelve, and every few past that', () => {
    const { unmount } = draw()
    for (const c of COLUMNS) expect(screen.getByText(c)).toBeInTheDocument()
    unmount()
    const hours = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'))
    render(
      <Heatmap
        label="Tickets by hour"
        rows={['Mon']}
        columns={hours}
        values={[hours.map((_, h) => h)]}
      />,
    )
    const foot = [...document.querySelectorAll('[data-chart] [role="group"] > span')]
      .map((s) => s.textContent)
      .filter(Boolean)
      .slice(1)
    // Every third hour, but not 21: it would crowd 23, the last.
    expect(foot).toEqual(['00', '03', '06', '09', '12', '15', '18', '23'])
  })
})

describe('Heatmap column labels', () => {
  it('centres each under its column, but sets the last flush with the right edge', () => {
    draw()
    const edge = (text: string) => screen.getByText(text).parentElement!
    expect(edge('08:00')).toHaveClass('justify-center')
    expect(edge('10:00')).toHaveClass('justify-center')
    // A last label wider than its column runs back left, not past the chart's edge.
    expect(edge('12:00')).toHaveClass('justify-end')
    expect(screen.getByText('12:00')).toHaveClass('min-w-full', 'shrink-0')
  })
})

describe('Heatmap axis titles', () => {
  const grid = () => plot().getAttribute('style') ?? ''

  it('draws neither unless asked, and keeps the grid as it was', () => {
    draw()
    // jsdom writes the 0 as `0px`.
    expect(grid()).toContain('fit-content(40%) repeat(3, minmax(0px, 1fr))')
    expect(grid()).not.toContain('20px')
  })

  it('stands the y title up the left of every row, reading bottom to top', () => {
    draw({ yTitle: 'Day' })
    const title = screen.getByText('Day')
    expect(title).toHaveClass('rotate-180', '[writing-mode:vertical-rl]')
    // A 20px column of its own, spanning the rows, then the row labels and the cells.
    expect(grid()).toContain('20px fit-content(40%) repeat(3, minmax(0px, 1fr))')
    expect(title.parentElement!.parentElement).toHaveStyle({ gridRow: '1 / span 2' })
  })

  it('centres the x title under the cells, not under the row labels', () => {
    draw({ xTitle: 'Hour' })
    const title = screen.getByText('Hour')
    expect(title).toHaveClass('text-center')
    expect(title).toHaveStyle({ gridColumn: '2 / -1' })
    // The last thing in the grid, after the column labels.
    expect(plot().lastElementChild).toBe(title)
  })

  it('starts the x title a column later when there is a y title', () => {
    draw({ xTitle: 'Hour', yTitle: 'Day' })
    expect(screen.getByText('Hour')).toHaveStyle({ gridColumn: '3 / -1' })
  })
})

describe('Heatmap drawn compact', () => {
  it('has shorter cells in a compact UI, unless given a height', () => {
    const grid = { label: 'Tickets', rows: ['Mon'], columns: ['00:00'], values: [[1]] }
    const { rerender } = render(
      <UiSizeProvider value="compact">
        <Heatmap {...grid} />
      </UiSizeProvider>,
    )
    const cell = () => document.querySelector<HTMLElement>('[data-row="Mon"]')!
    expect(cell()).toHaveStyle({ height: '20px' })
    rerender(
      <UiSizeProvider value="compact">
        <Heatmap {...grid} cellHeight={30} />
      </UiSizeProvider>,
    )
    expect(cell()).toHaveStyle({ height: '30px' })
  })
})

describe('Heatmap when its cells change under a tooltip', () => {
  it('puts the tooltip away when its cell is gone', async () => {
    const { rerender } = draw()
    plot().focus()
    await userEvent.keyboard('{End}')
    rerender(
      <Heatmap
        label="Tickets by hour"
        rows={ROWS}
        columns={COLUMNS.slice(0, 2)}
        values={VALUES.map((row) => row.slice(0, 2))}
      />,
    )
    expect(tooltip()).toBeNull()
    expect(live()).toBeEmptyDOMElement()
  })
})

describe('Heatmap with awkward data', () => {
  it('opens the tooltip of a single row upward', async () => {
    draw({ rows: ['Mon'], values: [[1, 2, 3]] })
    await userEvent.hover(cell('Mon', '08:00'))
    expect(tooltip()).toHaveClass('bottom-full')
  })
})
