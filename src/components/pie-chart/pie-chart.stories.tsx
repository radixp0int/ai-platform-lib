import type { Meta, StoryObj } from '@storybook/react-vite'
import { PieChart } from './pie-chart'

const CHANNELS = [
  { name: 'Email', value: 46 },
  { name: 'Chat', value: 31 },
  { name: 'Phone', value: 23 },
]

const meta = {
  title: 'Components/PieChart',
  component: PieChart,
  tags: ['autodocs'],
  args: { label: 'Tickets by channel', slices: CHANNELS, unit: 'tickets' },
  decorators: [(Story) => <div className="max-w-xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'One whole split into its parts. Largest slice first, clockwise from the top, each in the next series colour (`--color-series-1` to `-6`, an order checked for colour-blind readers), with a hairline of the surface between slices. Past six the smallest fold into a grey "Other", named in its tooltip. The key gives each amount and share, so nothing is read by colour alone. The pie takes focus; the arrow keys step through the slices. To compare parts closely, or more than six, a `BarList` reads better.',
      },
    },
  },
} satisfies Meta<typeof PieChart>

export default meta
type Story = StoryObj<typeof meta>

export const Pie: Story = {}

/** A ring, with the total in the middle. */
export const Donut: Story = { args: { donut: true } }

/** Eight parts: the five largest, and the last three folded into Other. */
export const Folded: Story = {
  args: {
    label: 'Answers by source',
    unit: 'answers',
    slices: [
      { name: 'Policies', value: 342 },
      { name: 'Runbooks', value: 261 },
      { name: 'Contracts', value: 188 },
      { name: 'FAQs', value: 120 },
      { name: 'Tickets', value: 64 },
      { name: 'Wiki', value: 31 },
      { name: 'Slides', value: 12 },
      { name: 'Email', value: 4 },
    ],
  },
}

/** One part is the whole: a full circle, no gap. */
export const Whole: Story = {
  args: { label: 'Tickets by channel', slices: [{ name: 'Email', value: 46 }], donut: true },
}

/** Nothing above zero: no whole to split, so the pie's place says so. */
export const Empty: Story = {
  args: {
    slices: [
      { name: 'Email', value: 0 },
      { name: 'Chat', value: 0 },
    ],
    donut: true,
  },
}

/**
 * `size="fill"`: the biggest pie a 288px tile holds beside its key. In a box
 * narrower than 28rem the key moves under the pie.
 */
export const Fill: Story = {
  args: { donut: true, size: 'fill' },
  decorators: [
    (Story) => (
      <div className="h-72 rounded-surface border border-line bg-panel-solid p-4" data-tile>
        <Story />
      </div>
    ),
  ],
}
