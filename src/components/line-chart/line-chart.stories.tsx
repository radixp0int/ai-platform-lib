import type { Meta, StoryObj } from '@storybook/react-vite'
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
          'Thin accent lines over a recessive grid, with a hover read-out. Where there is more than one series the lines differ by dash, not colour; name them with `LineKey` in a legend. `label` is the chart’s text alternative, so give it the headline numbers.',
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
