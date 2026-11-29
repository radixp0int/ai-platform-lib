import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import {
  COMMERCIAL_LOAN_TRACE,
  COMMERCIAL_LOAN_TRACE_BUREAU_FAILED,
} from '../../fixtures/commercialLoanTrace'
import { Alert } from '../../../primitives/alert'
import { DecisionForm } from '../decision-form'
import { SUPPORT_RUN } from '../run-step-groups/run-step-groups.fixtures'
import { TraceInspector } from './trace-inspector'

const step = (id: string, trace = COMMERCIAL_LOAN_TRACE) => trace.steps.find((s) => s.id === id)!
const stageName = (id: string) =>
  COMMERCIAL_LOAN_TRACE.stages.find((s) => s.id === step(id).stageId)!.name

const meta = {
  title: 'Workflows/Components/Trace inspector',
  component: TraceInspector,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-[52rem] max-w-full">
        <Story />
      </div>
    ),
  ],
  args: {
    step: step('memo'),
    stageName: stageName('memo'),
    runId: COMMERCIAL_LOAN_TRACE.id,
    onTabChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'One step opened up. A step that called a model shows its calls against the clock and the model’s own account of its reasoning; a tool or a person shows what it was asked and what it returned. Three tabs: the trace, the input and output side by side, and the raw record.',
      },
    },
  },
} satisfies Meta<typeof TraceInspector>
export default meta
type Story = StoryObj<typeof meta>

/** The credit memo: model calls mixed with two lookups, and the agent's reasoning. */
export const AgentStep: Story = {}

/** A tool that timed out. The notice says the run went on, because that is what a reader came to find out. */
export const FailedTool: Story = {
  args: {
    step: step('bureau', COMMERCIAL_LOAN_TRACE_BUREAU_FAILED),
    stageName: stageName('bureau'),
  },
}

/** The analyst the run is waiting on: how long so far, and who was asked. */
export const WaitingOnAPerson: Story = {
  args: { step: step('approve'), stageName: stageName('approve') },
}

/** A review this loan is too small to need. */
export const Skipped: Story = {
  args: { step: step('senior'), stageName: stageName('senior') },
}

/** A step that has not started has nothing to measure yet. */
export const NotStarted: Story = {
  args: { step: step('notify'), stageName: stageName('notify') },
}

/** What the step saw and what it returned, side by side. */
export const InputAndOutput: Story = { args: { defaultTab: 'io' } }

export const RawSpan: Story = { args: { defaultTab: 'raw' } }

const support = (id: string) => SUPPORT_RUN.steps.find((s) => s.id === id)!

/**
 * A step someone has to answer, as the run page shows it: a context line, the
 * host's status words, an approval bar above the facts, and the Summary tab.
 */
export const SummaryWithActions: Story = {
  args: {
    step: support('approve-the-refund'),
    stageName: 'Decide',
    runId: SUPPORT_RUN.id,
    defaultTab: 'summary',
    statusLabel: 'Needs you',
    context: 'Decide · step 1 of 1',
    actions: (
      <Alert variant="bar" tone="warning" title="Your approval is needed" icon={false}>
        <span className="mb-2.5 block">Due today 3:15 PM · 45m left</span>
        <DecisionForm
          id="story-decide"
          decisions={['approved', 'changes', 'declined']}
          noteRequiredFor={['changes']}
          busy={false}
          onDecide={fn()}
        />
      </Alert>
    ),
  },
}

/** A failed system call: it opens on Trace, with the failed calls in red and the retries counted. */
export const FailedCallWithActions: Story = {
  args: {
    step: support('refunds-precheck'),
    stageName: 'Notify',
    runId: SUPPORT_RUN.id,
    defaultTab: 'trace',
    context: 'Notify · step 1 of 1',
    actions: (
      <Alert variant="bar" tone="error" title="refunds.precheck failed">
        {support('refunds-precheck').failure}
      </Alert>
    ),
  },
}
