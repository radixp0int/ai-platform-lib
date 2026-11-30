import type { Meta, StoryObj } from '@storybook/react-vite'
import { ColumnChart } from './column-chart'

const DAYS = ['Nov 9', 'Nov 10', 'Nov 11', 'Nov 12', 'Nov 13', 'Nov 14', 'Nov 15']
const ERRORS = [14, 9, 18, 7, 11, 5, 8]
const TIMEOUTS = [6, 4, 11, 2, 5, 1, 3]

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
  args: {
    label: 'Errors per day, 72 in all',
    labels: DAYS,
    values: ERRORS,
    describe: (i) => `${DAYS[i]}: ${ERRORS[i]} errors`,
  },
  parameters: {
    docs: {
      description: {
        component:
          'One column a day or an hour, in the accent. `describe` writes the tooltip for the column under the pointer, and `part` draws a share of each column solid with the rest faint.',
      },
    },
  },
} satisfies Meta<typeof ColumnChart>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One type picked out of each day's total. */
export const Part: Story = {
  args: {
    label: 'Timeouts out of all errors per day',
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
