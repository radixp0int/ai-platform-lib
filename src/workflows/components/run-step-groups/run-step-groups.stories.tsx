import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { RunStepGroups } from './run-step-groups'
import { SUPPORT_RUN } from './run-step-groups.fixtures'
import type { RunStepGroupsProps } from './types'

function Held(props: RunStepGroupsProps) {
  const [selected, setSelected] = useState(props.selectedId)
  return (
    <RunStepGroups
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
  title: 'Workflows/Components/Run step groups',
  component: RunStepGroups,
  tags: ['autodocs'],
  render: (args) => <Held {...args} />,
  decorators: [
    (Story) => (
      <div className="h-[36rem] w-[23rem] max-w-full border border-line bg-panel-solid">
        <Story />
      </div>
    ),
  ],
  args: {
    trace: SUPPORT_RUN,
    selectedId: 'approve-the-refund',
    onSelect: fn(),
    onFilterChange: fn(),
    className: 'h-full',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Every step of a run, grouped under its stage: the list half of a run’s details. Finished and queued stages start folded to one header line (name, state, a mark per step, how many and how long); the stage the run is on, and any with a failed step, stay open. Filters and a search narrow it to what matters.',
      },
    },
  },
} satisfies Meta<typeof RunStepGroups>
export default meta
type Story = StoryObj<typeof meta>

/** Waiting on you: that stage and the failed one open, the rest folded. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** The step waits on someone else: the host names them. */
export const WaitingOnSomeoneElse: Story = { args: { waitingLabel: () => 'Waiting on Dana W.' } }

/** The host holds the filter, as the run page's "1 failed step" counter does. */
export const OnlyFailed: Story = { args: { filter: 'failed' } }
