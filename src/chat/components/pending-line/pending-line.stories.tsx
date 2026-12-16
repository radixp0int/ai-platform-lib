import type { Meta, StoryObj } from '@storybook/react-vite'
import { PendingLine } from './pending-line'

const meta = {
  title: 'Chat/Components/PendingLine',
  component: PendingLine,
  tags: ['autodocs'],
  argTypes: { label: { control: 'object' } },
  decorators: [(Story) => <div className="max-w-2xl">{Story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          'The words under the orb between “sent” and the first thing back, for the turns whose first event takes a while. It says nothing for the first 200 ms, so a quick reply never flashes it, and its place is held from the start. It is drawn as the reasoning toggle is, so when reasoning starts the toggle takes over where the words stood. Reload the story to see it from the start.',
      },
    },
  },
} satisfies Meta<typeof PendingLine>

export default meta
type Story = StoryObj<typeof meta>

/** The library wording: `Working on it…`, then `Still working on it…` at 5 s and `This is taking longer than usual…` at 10 s. */
export const Default: Story = {}

/** A string says the same thing throughout. */
export const CustomWords: Story = { args: { label: 'Looking through your files…' } }

/**
 * A list of steps says something new once each `after` (seconds) has passed. A step's text can
 * be a node, and the steps need not be sorted.
 */
export const CustomSteps: Story = {
  args: {
    label: [
      { text: 'Looking it up…' },
      { after: 3, text: 'Still looking…' },
      {
        after: 8,
        text: (
          <>
            Almost there — thanks for <b>waiting</b>…
          </>
        ),
      },
    ],
  },
}

/** `null`, `false`, an empty string or an empty list: nothing is drawn, and no place is held. */
export const Off: Story = { args: { label: null } }
