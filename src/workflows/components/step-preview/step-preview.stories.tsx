import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { StepPreview } from './step-preview'

const meta = {
  title: 'Workflows/Components/Step preview',
  component: StepPreview,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-88 p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    stage: 'Approve',
    title: 'Buyer approval',
    summary: 'Waiting on you, due in 3h 40m.',
    onOpen: fn(),
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'A short card for the step picked on a canvas, with a way into its full details. Position it with `className`.',
      },
    },
  },
} satisfies Meta<typeof StepPreview>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A step named as code. */
export const Code: Story = {
  args: { stage: 'Checks', title: 'registry.lookup', mono: true, summary: 'Took 2.1 s.' },
}

/** A title alone, with the host's own word for opening. */
export const TitleOnly: Story = {
  args: { stage: undefined, summary: undefined, openLabel: 'Open step' },
}
