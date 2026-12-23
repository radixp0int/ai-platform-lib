import type { Meta, StoryObj } from '@storybook/react-vite'
import { Histogram } from './histogram'

// 1,284,300 answers by how long each took, in quarter second bins from nothing;
// the last bin holds everything from 7 s up.
const COUNTS = [
  23, 3404, 25871, 66874, 105372, 128278, 134695, 129176, 116878, 101748, 86294, 71890, 59161,
  48283, 39188, 31696, 25585, 20635, 16641, 13429, 10847, 8775, 7110, 5771, 4694, 3826, 3126, 2559,
  12471,
]

const seconds = (value: number) => `${value} s`

const meta = {
  title: 'Components/Histogram',
  component: Histogram,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[44rem] p-6 pt-16">
        <Story />
      </div>
    ),
  ],
  args: {
    label: 'How long 1,284,300 answers took: median 2.1 s, 95th percentile 4.9 s',
    counts: COUNTS,
    binWidth: 0.25,
    openEnded: true,
    format: seconds,
    formatCount: (count) =>
      count.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 }),
    labels: { count: 'Answers' },
    height: 220,
  },
  parameters: {
    docs: {
      description: {
        component:
          'How a set of values is spread, from counts already taken: a column a bin, the x axis on round values, and `marks` ruled across. It takes `counts` rather than raw values, so it draws a million as fast as a hundred; work the marks out from the raw values. The plot takes focus: ← → step through the bins, Home and End jump to the ends, Esc puts the tooltip away.',
      },
    },
  },
} satisfies Meta<typeof Histogram>
export default meta
type Story = StoryObj<typeof meta>

/** With the median and the 95th percentile ruled across. */
export const Default: Story = {
  args: {
    marks: [
      { name: 'Median', value: 2.1 },
      { name: '95th', value: 4.9, dash: 'dashed' },
    ],
  },
}

/** Just the spread, with both axes named. */
export const Plain: Story = {
  args: { xTitle: 'Time to answer', yTitle: 'Answers' },
}

/** Nothing counted: the plot's place keeps its height and says so. */
export const Empty: Story = { args: { label: 'How long answers took', counts: [] } }

/** `height="fill"`: the plot takes whatever a 288px tile leaves after the labels under it. */
export const Fill: Story = {
  args: { height: 'fill', marks: [{ name: 'Median', value: 2.1 }] },
  decorators: [
    (Story) => (
      <div className="h-72 rounded-surface border border-line bg-panel-solid p-4" data-tile>
        <Story />
      </div>
    ),
  ],
}
