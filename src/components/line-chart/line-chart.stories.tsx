import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentedControl } from '../../primitives/segmented-control'
import { LineChart } from './line-chart'
import { LineKey } from './line-key'
import type { LineSeries } from './types'

const DAYS = ['Nov 9', 'Nov 10', 'Nov 11', 'Nov 12', 'Nov 13', 'Nov 14', 'Nov 15']

const SCORES: LineSeries[] = [
  { name: 'Grounded', values: [88, 90, 89, 92, 93, 91, 94] },
  { name: 'Relevant', values: [82, 81, 85, 84, 86, 88, 87], dash: 'dashed' },
  { name: 'Complete', values: [71, 74, 73, 76, 75, 79, 80], dash: 'dotted' },
]

const meta = {
  title: 'Components/Line chart',
  component: LineChart,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[44rem] p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    label: 'Questions per day, 1,284 in all',
    series: [{ name: 'Questions', values: [162, 188, 201, 174, 190, 168, 201] }],
    labels: DAYS,
    min: 0,
    max: 240,
    ticks: [0, 120, 240],
    format: (value) => value.toLocaleString('en-US'),
  },
  parameters: {
    docs: {
      description: {
        component:
          'Thin accent lines over a recessive grid, with a hover read-out. Where there is more than one series the lines differ by dash, not colour; name them with `LineKey` in a legend. `band` shades from the first line up to a second value, and `brush` picks the part of a longer run to show. `label` is the chart’s text alternative, so give it the headline numbers.',
      },
    },
  },
} satisfies Meta<typeof LineChart>
export default meta
type Story = StoryObj<typeof meta>

/** One series. */
export const Default: Story = {}

/** One series shaded underneath, with its latest value marked. */
export const AreaWithEndMarker: Story = { args: { area: true, endMarker: true } }

/** Several series, told apart by dash, under a legend built from `LineKey`. */
export const SeveralSeries: Story = {
  args: {
    label: 'Evaluation scores, Nov 9 to Nov 15',
    series: SCORES,
    min: 60,
    max: 100,
    ticks: [60, 80, 100],
    format: (value) => `${value}%`,
  },
  render: (args) => (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-4 text-ui-compact text-ink">
        {args.series.map((s) => (
          <li key={s.name} className="flex items-center gap-1.5">
            <LineKey dash={s.dash} />
            {s.name}
          </li>
        ))}
      </ul>
      <LineChart {...args} />
    </div>
  ),
}

/**
 * `stacked`: each series sits on the one before, the first at the foot, in the
 * series colours unless given its own. The read-out gives each band and their total.
 */
export const Stacked: Story = {
  args: {
    label: 'Questions per day by channel, 1,284 in all',
    series: [
      { name: 'Chat', values: [92, 104, 110, 98, 101, 90, 112] },
      { name: 'Email', values: [46, 52, 57, 49, 56, 50, 58] },
      { name: 'Phone', values: [24, 32, 34, 27, 33, 28, 31] },
    ],
    stacked: true,
    max: 240,
    ticks: [0, 80, 160, 240],
  },
}

/** No labels: the plot's place keeps its height and says so. */
export const Empty: Story = { args: { labels: [], series: [] } }

/** `height="fill"`: the plot takes whatever a 288px tile leaves after the labels under it. */
export const Fill: Story = {
  args: { area: true, height: 'fill' },
  decorators: [
    (Story) => (
      <div className="h-72 rounded-surface border border-line bg-panel-solid p-4" data-tile>
        <Story />
      </div>
    ),
  ],
}

// Ninety days of response times, one every five minutes: slower in working
// hours and drifting up, with the odd slow one. Made up, and the same each time.
const FIRST = Date.UTC(2026, 8, 24)
const FIVE_MINUTES = 5 * 60_000
const TIMES = Array.from({ length: 90 * 288 }, (_, i) => {
  const hour = (i % 288) / 12
  const weekend = [0, 6].includes(new Date(FIRST + i * FIVE_MINUTES).getUTCDay())
  const busy = Math.exp(-(((hour - 11) / 3) ** 2)) + Math.exp(-(((hour - 15) / 3) ** 2))
  const chance = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  const slow = Math.abs(Math.sin(i * 78.233) * 24634.6345) % 1 < 0.004 ? 2.5 : 0
  return 1.4 + busy * (weekend ? 0.3 : 1.1) + i / 90_000 + (chance - 0.5) * 0.8 + slow
})

/** A share of the ninety days, as a date. */
function dateAt(fraction: number, time = false): string {
  const at = new Date(FIRST + Math.round(fraction * (TIMES.length - 1)) * FIVE_MINUTES)
  return at.toLocaleString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(time && { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  })
}

/**
 * What a server would send for a window: up to 180 buckets, each with its
 * median, its 95th percentile and when it starts.
 */
function buckets([from, to]: readonly [number, number]) {
  const lo = Math.round(from * TIMES.length)
  const hi = Math.max(lo + 1, Math.round(to * TIMES.length))
  const count = Math.min(180, hi - lo)
  const days = (to - from) * 90
  return Array.from({ length: count }, (_, b) => {
    const start = lo + Math.floor((b * (hi - lo)) / count)
    const held = TIMES.slice(start, lo + Math.floor(((b + 1) * (hi - lo)) / count))
    held.sort((a, z) => a - z)
    const when = dateAt(start / (TIMES.length - 1), true)
    return {
      // Within a day the foot reads in hours, over a few in both, over more in
      // dates: so two labels along it are never the same.
      label: days <= 1.5 ? when.slice(-5) : days <= 14 ? when : dateAt(start / (TIMES.length - 1)),
      title: when,
      median: held[Math.floor(held.length / 2)],
      p95: held[Math.min(held.length - 1, Math.floor(held.length * 0.95))],
    }
  })
}

const OVERVIEW = buckets([0, 1]).map((bucket) => bucket.median)

const RANGES = [
  { value: '90', label: '90d' },
  { value: '30', label: '30d' },
  { value: '7', label: '7d' },
  { value: '1', label: '24h' },
]

/**
 * A long run of time: `band` shades from the median up to the 95th percentile,
 * and `brush` picks the part to show. The chart draws what it is given, so on
 * each new window hand it that window's points: here up to 180, whatever the
 * window's length, as a server would.
 */
export const Zoomable: Story = {
  args: { label: 'Response time, median and 95th percentile' },
  render: function ZoomableStory(args) {
    const [window, setWindow] = useState<[number, number]>([1 - 7 / 90, 1])
    const shown = buckets(window)
    const days = String(Math.round((window[1] - window[0]) * 90))
    return (
      <div className="flex flex-col gap-3">
        <SegmentedControl
          label="Range"
          className="self-end"
          value={window[1] > 0.999 ? days : ''}
          options={RANGES}
          onValueChange={(value) => setWindow([1 - Number(value) / 90, 1])}
        />
        <LineChart
          {...args}
          labels={shown.map((bucket) => bucket.label)}
          titles={shown.map((bucket) => bucket.title)}
          series={[{ name: 'Median', values: shown.map((bucket) => bucket.median) }]}
          band={{ name: '95th percentile', values: shown.map((bucket) => bucket.p95) }}
          min={0}
          max={8}
          ticks={[0, 2, 4, 6, 8]}
          format={(value) => `${value} s`}
          readout={(value) => `${value.toFixed(1)} s`}
          height={220}
          brush={{
            overview: OVERVIEW,
            window,
            onWindowChange: setWindow,
            minWindow: 1 / 90,
            formatPosition: (fraction) => dateAt(fraction),
          }}
        />
      </div>
    )
  },
}
