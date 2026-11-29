import type { Meta, StoryObj } from '@storybook/react-vite'
import { LiveRunStrip } from './live-run-strip'

const meta = {
  title: 'Workflows/Components/Live run strip',
  component: LiveRunStrip,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[52rem] p-6">
        <Story />
      </div>
    ),
  ],
  args: {
    subject: 'Harbor Street Supply Co.',
    line: 'Stage 3 of 4, Approve · waiting on you, due in 3h 40m',
    segments: ['done', 'done', 'current', 'upcoming'],
    stageLabel: 'Stage 3 of 4',
    needsYou: true,
    reviewHref: '#review',
    detailsHref: '#details',
    liveHref: '#canvas',
  },
  parameters: {
    docs: {
      description: {
        component:
          'A workflow’s live run as a square status strip. When it waits on the reader the edge is amber and Review leads the actions.',
      },
    },
  },
} satisfies Meta<typeof LiveRunStrip>
export default meta
type Story = StoryObj<typeof meta>

export const NeedsYou: Story = {}

/** Running on its own: a blue edge and no Review. */
export const Running: Story = {
  args: {
    needsYou: false,
    line: 'Stage 2 of 4, Checks · running',
    segments: ['done', 'current', 'upcoming', 'upcoming'],
    stageLabel: 'Stage 2 of 4',
  },
}

/** A long line wraps above the actions on a narrow screen. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="max-w-[22rem]">
        <Story />
      </div>
    ),
  ],
}
