import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'
import { Slider } from '../../primitives/slider'
import { ColumnChart } from '../column-chart'
import { Heatmap } from '../heatmap'
import { LineChart } from '../line-chart'
import { PieChart } from '../pie-chart'
import { ScatterChart } from '../scatter-chart'
import { ChartEmpty } from './chart-empty'
import { ChartKey } from './chart-key'
import { OTHER_COLOR, SERIES_COLORS } from './palette'
import { Swatch } from './swatch'
import { TipRow, TipTitle } from './tip-row'
import { chartTooltipClass } from '../../hooks/useChartTooltip'

const HUES = [
  'Blue',
  'Orange',
  'Aqua',
  'Yellow',
  'Magenta',
  'Green',
  'Violet',
  'Red',
  'Sky',
  'Brown',
]

const meta = {
  title: 'Components/ChartKit',
  component: ChartKey,
  tags: ['autodocs'],
  args: {
    items: [
      { name: 'Chat', color: SERIES_COLORS[0] },
      { name: 'Email', color: SERIES_COLORS[1] },
      { name: 'Phone', color: SERIES_COLORS[2] },
    ],
  },
  // A dashboard sets its own width; everything else is drawn at a column's.
  decorators: [
    (Story, { parameters }) =>
      parameters.fullWidth ? Story() : <div className="max-w-2xl">{Story()}</div>,
  ],
  parameters: {
    docs: {
      description: {
        component: `The pieces every chart is built from, so they look and behave alike: the series colours, the mark a series is drawn with (\`Swatch\`), a key (\`ChartKey\`), tooltip rows (\`TipTitle\`, \`TipRow\`), the empty state (\`ChartEmpty\`) and the spoken tooltip (\`ChartLive\`). \`useChartTooltip\` and \`stepThrough\` give the tooltip and its arrow keys.

**Series colours.** Ten slots, \`--color-series-1\` to \`-10\`, each stepped for light and for dark. Give each series the next one in order, never cycle them, and fold the rest into "Other" (\`--color-series-other\`, a grey). The order is what keeps neighbours apart for colour-blind readers: every adjacent pair is checked in light on white and in dark on navy and graphite. Stacks and pies use up to six; a scatter plot the first three, the most that stay apart when every pair can meet. \`seriesColor(k)\` gives the \`k\`th.

**Size.** A chart's \`height\` is pixels by default, or \`'fill'\` to take its parent's height (\`size\` for a pie), as the Fill story shows. Under 24rem wide, or in a compact UI, a chart draws compact (\`useCompact\`): shorter by default, its marks and key closer, no text under 11px. \`useBox\` measures the plot; \`useLabelStep\` and \`LabelProbe\` thin a chart's labels when they would run together.

**Surface.** Gaps and rings between touching marks are painted in \`--color-chart-surface\`, the panel by default. A frame with its own background sets \`--chart-surface\`, as the chart block's figure does.`,
      },
    },
  },
} satisfies Meta<typeof ChartKey>

export default meta
type Story = StoryObj<typeof meta>

/** The ten series colours in order, then the grey of "Other". Switch the mode to see their dark steps. */
export const Palette: Story = {
  render: () => (
    <ol className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3 text-[12px]">
      {[...SERIES_COLORS, OTHER_COLOR].map((color, k) => (
        <li key={color} className="flex items-center gap-2" data-slot={k + 1}>
          <span
            aria-hidden="true"
            className="h-8 w-10 shrink-0 rounded-control"
            style={{ background: color }}
          />
          <span className="flex flex-col">
            <b className="font-semibold text-ink-strong">{HUES[k] ?? 'Other'}</b>
            <code className="text-[11px] text-ink-soft">
              {k < SERIES_COLORS.length ? `series-${k + 1}` : 'series-other'}
            </code>
          </span>
        </li>
      ))}
    </ol>
  ),
}

/** A key: each series' mark and name. Marks can be a block, a dot, a diamond or a line in a dash. */
export const Key: Story = {
  args: {
    items: [
      { name: 'Large', shape: 'circle', color: SERIES_COLORS[0] },
      { name: 'Medium', shape: 'square', color: SERIES_COLORS[1] },
      { name: 'Small', shape: 'diamond', color: SERIES_COLORS[2] },
      { name: 'Median', shape: 'line' },
      { name: 'Slowest tenth', shape: 'line', dash: 'dashed' },
      { name: 'Target', shape: 'line', dash: 'dotted', color: 'var(--color-success)' },
    ],
  },
}

/** A tooltip's rows: a title, a strong row for a total, then each series with its mark. */
export const Tooltip: Story = {
  render: () => (
    <div className="relative h-32">
      <div className={`${chartTooltipClass} top-0 left-0`} data-tooltip>
        <TipTitle>Dec 3</TipTitle>
        <TipRow name="Phone" value="34" swatch={{ color: SERIES_COLORS[2] }} />
        <TipRow name="Email" value="57" swatch={{ color: SERIES_COLORS[1] }} />
        <TipRow name="Chat" value="110" swatch={{ color: SERIES_COLORS[0] }} />
        <TipRow strong name="Total" value="201" />
      </div>
    </div>
  ),
}

/** A chart with nothing to draw: its height kept, its name kept for a screen reader, and one sentence. */
export const Empty: Story = {
  render: () => <ChartEmpty label="Tickets by channel" height={160} />,
}

/** The marks on their own, small and in a key's size. */
export const Swatches: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {(['square', 'circle', 'diamond', 'line'] as const).map((shape) => (
        <span key={shape} className="flex items-center gap-2">
          <Swatch shape={shape} size="sm" color={SERIES_COLORS[0]} />
          <Swatch shape={shape} color={SERIES_COLORS[0]} />
        </span>
      ))}
    </div>
  ),
}

const DAYS = ['Nov 9', 'Nov 10', 'Nov 11', 'Nov 12', 'Nov 13', 'Nov 14', 'Nov 15']

/** One tile of a dashboard: a title, then a chart filling the rest. */
function Tile({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      className="flex min-w-0 flex-col gap-3 rounded-surface border border-line bg-panel-solid p-4"
      data-tile={title}
    >
      <h3 className="text-[13px] font-bold text-ink-strong">{title}</h3>
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  )
}

function Dashboard() {
  const [rowHeight, setRowHeight] = useState(280)
  const [width, setWidth] = useState(1000)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-x-8 gap-y-3 text-[12px] text-ink-soft">
        <div className="flex w-64 flex-col gap-1">
          Tile height
          <Slider
            aria-label="Tile height"
            min={180}
            max={460}
            step={10}
            value={rowHeight}
            onValueChange={setRowHeight}
            showValue
            formatValue={(v) => `${v}px`}
          />
        </div>
        <div className="flex w-64 flex-col gap-1">
          Dashboard width
          <Slider
            aria-label="Dashboard width"
            min={320}
            max={1200}
            step={20}
            value={width}
            onValueChange={setWidth}
            showValue
            formatValue={(v) => `${v}px`}
          />
        </div>
      </div>
      <div
        className="grid grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-4"
        style={{ maxWidth: width, gridAutoRows: rowHeight }}
        data-dashboard
      >
        <Tile title="Questions per day by outcome">
          <ColumnChart
            label="Questions per day by outcome"
            labels={DAYS}
            height="fill"
            series={[
              { name: 'Answered', values: [40, 52, 47, 38, 55, 21, 18] },
              { name: 'No answer', values: [4, 3, 6, 2, 3, 1, 2] },
            ]}
          />
        </Tile>
        <Tile title="Tickets by channel">
          <PieChart
            label="Tickets by channel"
            donut
            size="fill"
            unit="tickets"
            slices={[
              { name: 'Email', value: 46 },
              { name: 'Chat', value: 31 },
              { name: 'Phone', value: 23 },
            ]}
          />
        </Tile>
        <Tile title="Questions per day">
          <LineChart
            label="Questions per day, 1,284 in all"
            area
            height="fill"
            labels={DAYS}
            series={[{ name: 'Questions', values: [162, 188, 201, 174, 190, 168, 201] }]}
            min={0}
            max={240}
            ticks={[0, 120, 240]}
            format={(v) => v.toLocaleString('en-US')}
          />
        </Tile>
        <Tile title="Reply time against satisfaction">
          <ScatterChart
            label="Satisfaction falls as the first reply takes longer"
            height="fill"
            series={[
              {
                name: 'Teams',
                points: [
                  { label: 'Billing', x: 1.2, y: 94 },
                  { label: 'Claims', x: 3.8, y: 81 },
                  { label: 'Onboarding', x: 2.1, y: 90 },
                  { label: 'Payments', x: 5.6, y: 72 },
                  { label: 'Policies', x: 0.8, y: 96 },
                  { label: 'Support', x: 2.9, y: 86 },
                ],
              },
            ]}
            x={{ ticks: [0, 2, 4, 6], title: 'First reply (hours)' }}
            y={{ ticks: [60, 80, 100], format: (v) => `${v}%` }}
          />
        </Tile>
      </div>
    </div>
  )
}

/**
 * Charts filling the tiles of a dashboard: each takes `height="fill"` (a pie,
 * `size="fill"`) and grows into whatever its tile leaves after the title, key
 * and labels. Move the sliders: the plots follow the tiles' height, the tiles
 * wrap as the dashboard narrows, and the pie moves its key underneath once its
 * tile is narrower than 28rem.
 */
export const Fill: Story = {
  parameters: { fullWidth: true },
  render: () => <Dashboard />,
}

/** A frame that clips, as a card with `overflow-hidden` does, so a label past its edge shows. */
function Frame({ name, width, children }: { name: string; width: number; children: ReactNode }) {
  return (
    <div
      data-frame={`${name} ${width}`}
      className="overflow-hidden rounded-surface border border-line bg-panel-solid"
      style={{ width }}
    >
      {children}
    </div>
  )
}

const REVENUE = [12400, 9300, 18100, 7200, 11000, 5600, 8800]
const money = (v: number) => `$${v.toLocaleString('en-US')}`
const HOURS = Array.from({ length: 24 }, (_, h) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`)
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

/**
 * Every chart with axis labels wide enough to test it (`$25,000` against a y axis
 * built for `25`), and an x and a y title, in frames that clip, from a phone's width
 * down. No label or title runs into the plot, past the frame or into the next; the
 * e2e test measures each one.
 */
export const WideAxisLabels: Story = {
  parameters: { fullWidth: true },
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {[180, 260, 420].map((width) => (
        <div key={width} className="flex flex-col gap-6">
          <Frame name="Column" width={width}>
            <ColumnChart
              label="Revenue by day"
              labels={DAYS}
              values={REVENUE}
              ticks={[0, 12500, 25000]}
              format={money}
              xTitle="Day"
              yTitle="Revenue"
              describe={(i) => `${DAYS[i]}: ${money(REVENUE[i])}`}
            />
          </Frame>
          <Frame name="Line" width={width}>
            <LineChart
              label="Revenue by day"
              labels={DAYS}
              series={[{ name: 'Revenue', values: REVENUE }]}
              min={0}
              max={25000}
              ticks={[0, 12500, 25000]}
              format={money}
              xTitle="Day"
              yTitle="Revenue"
            />
          </Frame>
          <Frame name="Scatter" width={width}>
            <ScatterChart
              label="Revenue against orders"
              series={[
                {
                  name: 'Days',
                  points: [
                    { x: 0, y: 0 },
                    { x: 4000, y: 12000 },
                    { x: 10000, y: 25000 },
                  ],
                },
              ]}
              x={{ ticks: [0, 2500, 5000, 7500, 10000], format: money, title: 'Orders' }}
              y={{ ticks: [0, 12500, 25000], format: money, title: 'Revenue' }}
            />
          </Frame>
          <Frame name="Heatmap" width={width}>
            <Heatmap
              label="Questions by hour"
              rows={WEEKDAYS}
              columns={HOURS}
              values={WEEKDAYS.map((_, r) => HOURS.map((_, c) => (r + 1) * (c + 1)))}
              xTitle="Hour"
              yTitle="Day"
            />
          </Frame>
        </div>
      ))}
    </div>
  ),
}
