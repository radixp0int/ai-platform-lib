import type { Meta, StoryObj } from '@storybook/react-vite'
import { ScatterChart } from './scatter-chart'
import type { ScatterSeries } from './types'

const TEAMS: ScatterSeries = {
  name: 'Teams',
  points: [
    { label: 'Billing', x: 1.2, y: 94 },
    { label: 'Claims', x: 3.8, y: 81 },
    { label: 'Onboarding', x: 2.1, y: 90 },
    { label: 'Payments', x: 5.6, y: 72 },
    { label: 'Policies', x: 0.8, y: 96 },
    { label: 'Renewals', x: 4.4, y: 78 },
    { label: 'Support', x: 2.9, y: 86 },
    { label: 'Underwriting', x: 6.7, y: 69 },
  ],
}

const hours = (v: number) => `${v} h`

const meta = {
  title: 'Components/ScatterChart',
  component: ScatterChart,
  tags: ['autodocs'],
  args: {
    label: 'Satisfaction falls as the first reply takes longer',
    series: [TEAMS],
    x: { ticks: [0, 2, 4, 6, 8], title: 'First reply (hours)', readout: hours },
    y: { ticks: [60, 70, 80, 90, 100], title: 'Satisfaction', format: (v) => `${v}%` },
  },
  decorators: [(Story) => <div className="max-w-2xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'Two measures of the same things, one along each axis: one dot a thing. Up to three series, each in the next series colour and its own shape (circle, square, diamond), with a key once there are two. Each dot is a 24px target, so the pointer need not land on it; its tooltip names the point and gives both values under the axes’ titles. The plot takes focus, and the arrow keys step through the points from left to right.',
      },
    },
  },
} satisfies Meta<typeof ScatterChart>

export default meta
type Story = StoryObj<typeof meta>

export const Scatter: Story = {}

/** Three series, each its own colour and shape, named in the key. */
export const ThreeSeries: Story = {
  args: {
    label: 'Answer quality against length, by model',
    series: [
      {
        name: 'Large',
        points: [
          { x: 420, y: 92 },
          { x: 610, y: 95 },
          { x: 380, y: 90 },
          { x: 720, y: 94 },
          { x: 530, y: 93 },
        ],
      },
      {
        name: 'Medium',
        points: [
          { x: 300, y: 86 },
          { x: 450, y: 88 },
          { x: 260, y: 83 },
          { x: 510, y: 87 },
          { x: 350, y: 85 },
        ],
      },
      {
        name: 'Small',
        points: [
          { x: 180, y: 74 },
          { x: 240, y: 79 },
          { x: 150, y: 71 },
          { x: 290, y: 77 },
          { x: 210, y: 76 },
        ],
      },
    ],
    x: { ticks: [0, 200, 400, 600, 800], title: 'Answer length (words)' },
    y: { ticks: [70, 80, 90, 100], title: 'Graded quality', format: (v) => `${v}%` },
  },
}

/** No axis titles: the tooltip falls back to x and y. */
export const Untitled: Story = {
  args: {
    x: { ticks: [0, 2, 4, 6, 8] },
    y: { ticks: [60, 70, 80, 90, 100] },
  },
}

/** No points: the plot's place keeps its height and says so. */
export const Empty: Story = { args: { series: [{ name: 'Teams', points: [] }] } }

/** `height="fill"`: the plot takes whatever a 288px tile leaves after the axis titles and labels. */
export const Fill: Story = {
  args: { height: 'fill' },
  decorators: [
    (Story) => (
      <div className="h-72 rounded-surface border border-line bg-panel-solid p-4" data-tile>
        <Story />
      </div>
    ),
  ],
}
