import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatTile } from '../stat-tile'
import { InfoLabel } from './info-label'

const meta = {
  title: 'Primitives/Info label',
  component: InfoLabel,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[18rem] p-10 text-sm text-ink">
        <Story />
      </div>
    ),
  ],
  args: { label: 'Grounded', info: 'Answers whose claims are all backed by a source.' },
  parameters: {
    docs: {
      description: {
        component: 'A figure’s name with an explanation a hover or a focus away.',
      },
    },
  },
} satisfies Meta<typeof InfoLabel>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** As the label of a stat tile. */
export const OnAStatTile: Story = {
  render: (args) => <StatTile size="small" value="92" unit="%" label={<InfoLabel {...args} />} />,
}

/** A longer explanation wraps. */
export const LongExplanation: Story = {
  args: {
    label: 'Context precision',
    info: 'How much of what was retrieved for an answer was actually about the question, averaged over every question in the range.',
  },
}
