import type { Meta, StoryObj } from '@storybook/react-vite'
import { ThinkingBlock } from './thinking-block'

const TEXT =
  'The policy sets a first-reply target in hours. I need the current median and the volume, then compare. The Q2 report has both; the runbook matters only if a large refund is needed.'

const meta = {
  title: 'Chat/Components/ThinkingBlock',
  component: ThinkingBlock,
  tags: ['autodocs'],
  args: { text: TEXT, active: false, durationSec: 3 },
  decorators: [(Story) => <div className="max-w-2xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'The collapsible reasoning panel above an answer — shimmering “Thinking…” while active, “Reasoning paused” while stepped aside for a tool call, and “Thought for Ns” only once reasoning has genuinely finished.',
      },
    },
  },
} satisfies Meta<typeof ThinkingBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Finished: Story = {}

export const Active: Story = { args: { active: true, durationSec: undefined } }

/** Not active and no duration yet: reasoning handed off to a tool call. */
export const Paused: Story = { args: { active: false, durationSec: undefined } }

/**
 * `labels`: the words on the toggle, one per state — `thinking`, `thought` (words, or a
 * function of the seconds it took) and `paused`. One you leave out keeps the library wording.
 */
export const CustomWording: Story = {
  args: {
    labels: {
      thinking: 'Working on it…',
      thought: (seconds: number) => `Worked for ${seconds}s`,
      paused: 'Waiting on a tool',
    },
  },
}

/** The same wording while it thinks. */
export const CustomWordingActive: Story = {
  args: { ...CustomWording.args, active: true, durationSec: undefined },
}

/** And while reasoning is paused for a tool call. */
export const CustomWordingPaused: Story = {
  args: { ...CustomWording.args, active: false, durationSec: undefined },
}
