import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { fn } from 'storybook/test'
import { RunDock } from './run-dock'
import { RunDockAttention } from './run-dock-attention'
import { RunDockStages } from './run-dock-stages'
import type { RunDockPanel, RunDockProps } from './types'

/** The dock needs a host for its open sheet, and a canvas to float over. */
function Dock({
  open: initial,
  ...props
}: Omit<RunDockProps, 'open' | 'onOpenChange'> & { open?: RunDockPanel | null }) {
  const [open, setOpen] = useState<RunDockPanel | null>(initial ?? null)
  return (
    <div className="relative h-[30rem] rounded-surface border border-line bg-canvas">
      <RunDock
        {...props}
        open={open}
        onOpenChange={setOpen}
        className="absolute inset-x-3 bottom-4"
      />
    </div>
  )
}

const stages = (
  <RunDockStages
    stages={[
      { name: 'Intake', note: '2 steps · 0:48', state: 'done' },
      { name: 'Gather', note: '3 steps · 1:12', state: 'done' },
      { name: 'Analyze', note: '2 steps · 2:05', state: 'done' },
      { name: 'Approve', note: 'Waiting on Dana W.', state: 'current' },
      { name: 'Decide & notify', note: '2 steps · 1 error', state: 'failed' },
    ]}
    facts={[
      ['Vendor', 'Harbor Street Supply Co.'],
      ['Contract', 'Three-year supply · $450,000'],
      ['Run', '4821 · started 9:02 AM'],
      ['Elapsed', '3:29 working · 2h 10m waiting'],
      ['Owner', 'Dana Whitfield'],
      ['Next if approved', 'Draft decision letter'],
    ]}
  />
)

const attention = (
  <RunDockAttention
    groups={[
      {
        title: 'Needs approval',
        tone: 'needs',
        items: [
          {
            id: 'approve-review-memo',
            title: 'Approve review memo',
            meta: 'Approve stage · Dana Whitfield · due in 3h 40m',
            note: 'Includes 1 policy exception: parent company rating 672, policy asks for 680.',
            actions: [
              { label: 'Review', primary: true, onClick: fn() },
              { label: 'Remind Dana', onClick: fn() },
            ],
          },
        ],
      },
      {
        title: 'Errors',
        tone: 'danger',
        items: [
          {
            id: 'portal-notify',
            title: 'portal.notify failed',
            meta: 'Decide & notify · Pre-check returned 401',
            note: 'The vendor won’t be emailed until the portal key is renewed.',
            actions: [
              { label: 'Retry step', onClick: fn() },
              { label: 'Open the log', onClick: fn() },
            ],
          },
        ],
      },
    ]}
  />
)

const meta = {
  title: 'Workflows/Components/Run dock',
  component: RunDock,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The pill that floats at the foot of a run’s canvas: where the run is, and what needs a look. Each half opens a sheet above it (`RunDockStages`, `RunDockAttention`, or your own). The host holds which sheet is open. It is not modal; a sheet closes on its button or Escape. On a narrow canvas the attention words go and the numbers stay.',
      },
    },
  },
  args: {
    open: null,
    onOpenChange: fn(),
    run: {
      label: 'Approve · stage 4 of 5',
      segments: ['done', 'done', 'done', 'current', 'upcoming'],
      title: 'Run 4821 · Vendor contract review',
      aside: 'Stage 4 of 5',
      content: stages,
    },
    attention: {
      counts: [
        { count: 1, label: 'Needs approval', tone: 'needs' },
        { count: 1, label: 'Error', tone: 'danger' },
      ],
      aside: '1 approval · 1 error',
      content: attention,
    },
  },
  render: ({ onOpenChange: _, ...args }) => <Dock {...args} />,
} satisfies Meta<typeof RunDock>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The run's sheet: each stage with where it stands, then a few facts. */
export const RunSheet: Story = { args: { open: 'run' } }

/** What waits on someone, then what went wrong, each with what you can do about it. */
export const AttentionSheet: Story = { args: { open: 'attention' } }

/** Nothing needs a look: the second half is not drawn. */
export const NothingToLookAt: Story = {
  args: {
    run: {
      label: 'Gather · stage 2 of 5',
      segments: ['done', 'current', 'upcoming', 'upcoming', 'upcoming'],
      title: 'Run 4822 · Vendor contract review',
      content: stages,
    },
    attention: undefined,
  },
}

/** Past eight stages the segments become one bar, filled to the share done. */
export const TwelveStages: Story = {
  args: {
    run: {
      label: 'Contract sign-off · stage 8 of 12',
      segments: [...Array(7).fill('done'), 'current', ...Array(4).fill('upcoming')],
      title: 'Run 6107 · Supplier onboarding',
      content: stages,
    },
    attention: {
      counts: [{ count: 1, label: 'Needs approval', tone: 'needs' }],
      content: attention,
    },
  },
}

/** A narrow canvas keeps the numbers and drops the words beside them. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div className="max-w-[24rem]">
        <Story />
      </div>
    ),
  ],
}
