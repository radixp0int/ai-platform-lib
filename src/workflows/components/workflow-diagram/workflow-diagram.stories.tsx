import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { DIAGRAM_STAGES } from './workflow-diagram.fixtures'
import type { WorkflowDiagramProps } from './types'
import { WorkflowDiagram } from './workflow-diagram'

function Held(props: WorkflowDiagramProps) {
  const [selected, setSelected] = useState(props.selectedId)
  return (
    <WorkflowDiagram
      {...props}
      selectedId={selected}
      onSelect={(id) => {
        setSelected(id)
        props.onSelect(id)
      }}
    />
  )
}

const meta = {
  title: 'Workflows/Components/Workflow diagram',
  component: WorkflowDiagram,
  tags: ['autodocs'],
  render: (args) => <Held {...args} />,
  decorators: [
    (Story) => (
      <div className="max-w-[72rem] p-4">
        <Story />
      </div>
    ),
  ],
  args: {
    stages: DIAGRAM_STAGES,
    label: 'How every run is built: 3 stages and 5 steps',
    selectedId: 'approve',
    onSelect: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'How every run of a workflow is built, with every step named and pickable. `progress` draws the live run over it. Narrow, it scrolls sideways rather than squeezing the stages.',
      },
    },
  },
} satisfies Meta<typeof WorkflowDiagram>
export default meta
type Story = StoryObj<typeof meta>

/** The definition alone. */
export const Default: Story = {}

/** With a live run waiting on an approval. */
export const LiveRun: Story = {
  args: { progress: { done: ['opened', 'research', 'route'], current: 'approve' } },
}

export const Dark: Story = { ...LiveRun, globals: { mode: 'dark' } }
