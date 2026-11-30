import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ComponentProps } from 'react'
import { fn } from 'storybook/test'
import { Button } from '../../../primitives/button'
import { CancelRunDialog } from './cancel-run-dialog'

/** Opens the dialog from a button, as a run's menu would. */
function FromAButton(props: ComponentProps<typeof CancelRunDialog>) {
  const [runId, setRunId] = useState<string | null>(null)
  const [canceled, setCanceled] = useState(false)
  return (
    <div className="flex items-center gap-3 p-6 text-sm text-ink">
      <Button onClick={() => setRunId('R-2041')}>Cancel run…</Button>
      {canceled && <span>Run R-2041 canceled</span>}
      <CancelRunDialog
        {...props}
        runId={runId}
        onClose={() => {
          setRunId(null)
          props.onClose()
        }}
        onCancel={() => {
          setCanceled(true)
          props.onCancel()
        }}
      />
    </div>
  )
}

const meta = {
  title: 'Workflows/Components/Cancel run dialog',
  component: CancelRunDialog,
  tags: ['autodocs'],
  args: { runId: null, onClose: fn(), onCancel: fn() },
  render: (args) => <FromAButton {...args} />,
  parameters: {
    docs: {
      description: {
        component:
          'Asks before a run is canceled. It is open while `runId` is set; confirming calls `onCancel` and then `onClose`.',
      },
    },
  },
} satisfies Meta<typeof CancelRunDialog>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Open as it is asked for. */
export const Open: Story = {
  args: { runId: 'R-2041' },
  render: (args) => <CancelRunDialog {...args} />,
}

/** The host's own words. */
export const OwnWords: Story = {
  args: {
    runId: 'R-2041',
    labels: { title: (id) => `Stop ${id}?`, keep: 'Not yet', cancel: 'Stop it' },
  },
  render: (args) => <CancelRunDialog {...args} />,
}
