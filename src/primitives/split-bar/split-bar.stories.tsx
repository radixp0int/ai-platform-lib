import type { Meta, StoryObj } from '@storybook/react-vite'
import { SplitBar } from './split-bar'

const meta = {
  title: 'Primitives/Split bar',
  component: SplitBar,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[28rem] p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    parts: [
      { label: 'Helpful', value: 412 },
      { label: 'Not helpful', value: 31, tone: 'soft', min: 1.5 },
      { label: 'Not rated', value: 186, tone: 'rest' },
    ],
  },
  parameters: {
    docs: {
      description: {
        component:
          'A whole split into parts as one bar, with a legend giving each figure. Parts differ by how strong the accent is, not by hue.',
      },
    },
  },
} satisfies Meta<typeof SplitBar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A part too small to see is held to its `min`. */
export const Sliver: Story = {
  args: {
    parts: [
      { label: 'Passed', value: 998 },
      { label: 'Failed', value: 2, tone: 'soft', min: 1.5 },
    ],
  },
}

/** The host's own way of writing a figure. */
export const Formatted: Story = {
  args: {
    parts: [
      { label: 'Used', value: 38 },
      { label: 'Free', value: 12, tone: 'rest' },
    ],
    format: (value) => `${value} GB`,
  },
}

/** Every part is zero: an empty track, and a sentence for the legend. */
export const Empty: Story = {
  args: {
    parts: [
      { label: 'Helpful', value: 0 },
      { label: 'Not helpful', value: 0 },
    ],
    empty: 'No answers rated yet',
  },
}
