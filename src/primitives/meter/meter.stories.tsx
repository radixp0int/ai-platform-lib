import type { Meta, StoryObj } from '@storybook/react-vite'
import { Meter } from './meter'

const meta = {
  title: 'Primitives/Meter',
  component: Meter,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-56 p-4 text-ink">
        <Story />
      </div>
    ),
  ],
  args: { value: 212, max: 500, note: 'nearly full' },
  parameters: {
    docs: {
      description: {
        component:
          'A share used, in words with a thin bar under them. Give `note` the words that matter once the share reaches `warnAt`.',
      },
    },
  },
} satisfies Meta<typeof Meter>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** From `warnAt` the note is said. */
export const NearlyFull: Story = { args: { value: 468 } }

/** The host's own words for the figures. */
export const Formatted: Story = {
  args: {
    value: 38,
    max: 50,
    warnAt: 0.75,
    note: 'running low',
    format: (value, max) => `${value} GB of ${max} GB`,
  },
}
