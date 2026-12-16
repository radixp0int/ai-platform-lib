import type { Meta, StoryObj } from '@storybook/react-vite'
import { tools } from '../../fixtures/chat'
import { ToolCallChip } from './tool-call-chip'

const meta = {
  title: 'Chat/Components/ToolCallChip',
  component: ToolCallChip,
  tags: ['autodocs'],
  args: { tool: tools.done },
  parameters: {
    docs: {
      description: {
        component:
          'One tool call as a status chip — pulsing while running, a check when done, red with the reason when it fails. Finished calls expand to their input and output JSON.',
      },
    },
  },
} satisfies Meta<typeof ToolCallChip>

export default meta
type Story = StoryObj<typeof meta>

export const Running: Story = { args: { tool: tools.running } }

/** Click to expand the input/output JSON. */
export const Completed: Story = {}

export const Failed: Story = { args: { tool: tools.failed } }

export const AllStates: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-2">
      <ToolCallChip tool={tools.running} />
      <ToolCallChip tool={tools.done} />
      <ToolCallChip tool={tools.failed} />
    </div>
  ),
}

const labels = {
  running: (name: string) => `Looking in ${name}…`,
  input: 'What was asked',
  output: 'What came back',
}

/**
 * `labels`: the words on the chip — `running`, from the tool's name, and `input` and `output`
 * over the opened call. Click the finished one to see them.
 */
export const CustomWording: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-2">
      <ToolCallChip tool={tools.running} labels={labels} />
      <ToolCallChip tool={tools.done} labels={labels} />
    </div>
  ),
}
