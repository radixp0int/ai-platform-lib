import type { Meta, StoryObj } from '@storybook/react-vite'
import { evalPassRates, hourlyTickets, ticketHeatmap } from '../../chat/fixtures/charts'
import { Heatmap } from './heatmap'

const meta = {
  title: 'Components/Heatmap',
  component: Heatmap,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[44rem] p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    label: 'Tickets opened by weekday and hour',
    rows: ticketHeatmap.rows,
    columns: ticketHeatmap.columns,
    values: ticketHeatmap.values,
    unit: 'tickets',
  },
  parameters: {
    docs: {
      description: {
        component:
          'A grid of cells shaded by value: one hue, more is darker in light mode and brighter in dark. The scale above the plot names the values at its two ends; `domain` fixes them, such as `[0, 100]` for a share. A `null` cell is an empty outline, so missing never reads as low. Each cell has a tooltip; `describe` writes your own. The plot takes focus: the arrow keys move between cells, Home and End jump to the ends of a row, Esc puts the tooltip away. In chat, a ` ```chart ` fence draws one through `ChartBlock`.',
      },
    },
  },
} satisfies Meta<typeof Heatmap>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A share out of 100: `domain` pins the scale, and two suites were never run. */
export const Percentages: Story = {
  args: {
    label: 'Eval pass rate by prompt version and suite',
    rows: evalPassRates.rows,
    columns: evalPassRates.columns,
    values: evalPassRates.values,
    unit: '%',
    domain: [0, 100],
  },
}

/** Every hour of the week: the foot writes every third hour. */
export const ManyColumns: Story = {
  args: {
    label: 'Tickets opened by weekday and hour',
    rows: hourlyTickets.rows,
    columns: hourlyTickets.columns,
    values: hourlyTickets.values,
    cellHeight: 20,
  },
}

export const WithoutScale: Story = { args: { legend: false } }

/** No cell has a value: nothing to shade, so the grid's place says so. */
export const Empty: Story = {
  args: {
    rows: ['Mon', 'Tue', 'Wed'],
    columns: ['08:00', '10:00', '12:00'],
    values: [
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ],
    empty: 'No tickets this week',
  },
}
