import type { Decorator, Meta, StoryObj } from '@storybook/react-vite'
import { ColumnChart } from './column-chart'
import type { ColumnChartProps } from './types'

const DAYS = ['Nov 9', 'Nov 10', 'Nov 11', 'Nov 12', 'Nov 13', 'Nov 14', 'Nov 15']
const ERRORS = [14, 9, 18, 7, 11, 5, 8]
const TIMEOUTS = [6, 4, 11, 2, 5, 1, 3]
const ANSWERED = [40, 52, 47, 38, 55, 21, 18]
const NO_ANSWER = [4, 3, 6, 2, 3, 1, 2]

const FORTNIGHT = Array.from({ length: 14 }, (_, i) => `Nov ${i + 11}`)

const meta = {
  title: 'Components/Column chart',
  component: ColumnChart,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[44rem] p-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'One column a day or an hour, in the accent. `describe` writes the tooltip for the column under the pointer, and `part` draws a share of each column solid with the rest faint. `series` stacks each column into its types instead, each with its own colour, and draws the tooltip and a key for them. The plot takes focus: ← → step through the columns, Home and End jump to the ends, Esc puts the tooltip away.',
      },
    },
  },
} satisfies Meta<typeof ColumnChart>
export default meta
// The props are a union (one bar a day, or stacked), which `typeof meta` can't spell as args.
type Story = StoryObj<ColumnChartProps>

// The tooltip rises above the plot; leave it room in the story's frame.
const roomForTooltip: Decorator = (Story) => (
  <div className="pt-28">
    <Story />
  </div>
)

export const Default: Story = {
  args: {
    label: 'Errors per day, 72 in all',
    labels: DAYS,
    values: ERRORS,
    describe: (i) => `${DAYS[i]}: ${ERRORS[i]} errors`,
  },
}

/** One type picked out of each day's total. */
export const Part: Story = {
  args: {
    label: 'Timeouts out of all errors per day',
    labels: DAYS,
    values: ERRORS,
    part: TIMEOUTS,
    describe: (i) => `${DAYS[i]}: ${TIMEOUTS[i]} of ${ERRORS[i]} were timeouts`,
  },
}

/** A long run writes every few labels, keeping the last. */
export const LongRun: Story = {
  args: {
    label: 'Questions per day over four weeks',
    labels: Array.from({ length: 28 }, (_, i) => `Nov ${i + 1}`),
    values: Array.from({ length: 28 }, (_, i) => 40 + ((i * 17) % 29)),
    describe: (i) => `Nov ${i + 1}: ${40 + ((i * 17) % 29)} questions`,
    height: 200,
  },
}

/**
 * Each column split into types, the first at the foot. The tooltip gives the
 * column's total and each type, the top of the stack first, and slides back
 * inside the chart for the columns at its ends.
 */
export const Stacked: Story = {
  decorators: [roomForTooltip],
  args: {
    label:
      'Errors per day, Nov 11 to 24, by type: most days are a handful, with a spike of nine out-of-date sources on Nov 23',
    labels: FORTNIGHT,
    series: [
      {
        name: 'Unsupported claim',
        values: [3, 2, 2, 1, 1, 2, 2, 2, 2, 2, 1, 1, 2, 2],
        color: 'var(--color-accent)',
      },
      {
        name: 'Wrong citation',
        values: [1, 2, 1, 1, 1, 1, 2, 1, 2, 2, 0, 1, 1, 2],
        color: 'var(--color-success)',
      },
      {
        name: 'Out-of-date source',
        values: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 9, 1],
        color: 'var(--color-caution)',
      },
      {
        name: 'Timeout',
        values: [1, 3, 3, 1, 1, 3, 4, 2, 3, 2, 2, 1, 3, 3],
        color: 'var(--color-danger)',
      },
    ],
  },
}

/** `describe` still writes the tooltip, and `legend` can go when the page draws its own key. */
export const StackedOwnTooltip: Story = {
  decorators: [roomForTooltip],
  args: {
    label: 'Questions per day by outcome',
    labels: DAYS,
    legend: false,
    series: [
      { name: 'Answered', values: ANSWERED, color: 'var(--color-success)' },
      { name: 'No answer', values: NO_ANSWER, color: 'var(--color-caution)' },
    ],
    describe: (i) => `${DAYS[i]}: ${ANSWERED[i]} answered, ${NO_ANSWER[i]} not`,
  },
}
