import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import type { WorkflowPanelItem } from './types'
import { WorkflowsFlyout } from './workflows-flyout'
import { WorkflowsPanel } from './workflows-panel'

const WORKFLOWS: WorkflowPanelItem[] = [
  { id: 'vendor-review', name: 'Vendor contract review', status: 'needs', now: 'Waiting on you' },
  { id: 'onboarding', name: 'Supplier onboarding', status: 'waiting', now: 'Waiting on Legal' },
  { id: 'capacity', name: 'Capacity plan', status: 'failed', now: 'Forecast demand' },
  { id: 'release', name: 'Release readiness', status: 'running', now: 'Running checks' },
  { id: 'refresh', name: 'Supplier refresh', status: 'idle' },
]

const meta = {
  title: 'Workflows/Components/Workflows panel',
  component: WorkflowsPanel,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-65 border-r border-line bg-panel-solid p-3">
        <Story />
      </div>
    ),
  ],
  args: {
    workflows: WORKFLOWS,
    hrefFor: (id) => `#workflows/${id}`,
    allHref: '#workflows',
    allCurrent: true,
    onNavigate: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'A workflows app’s side panel: search, All workflows, then the workflows under where their live run stands. `WorkflowsFlyout` is the short list for a folded panel.',
      },
    },
  },
} satisfies Meta<typeof WorkflowsPanel>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One workflow being viewed. */
export const CurrentWorkflow: Story = { args: { currentId: 'onboarding', allCurrent: false } }

/** The short version: what needs you, and the way to all of them. */
export const Flyout: Story = {
  render: () => (
    <WorkflowsFlyout
      workflows={WORKFLOWS}
      hrefFor={(id) => `#workflows/${id}`}
      allHref="#workflows"
    />
  ),
}

/** Nothing running yet. */
export const Empty: Story = { args: { workflows: [] } }
