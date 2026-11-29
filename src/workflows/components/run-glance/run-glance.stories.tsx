import type { Meta, StoryObj } from '@storybook/react-vite'
import { Alert } from '../../../primitives/alert'
import { ButtonLink } from '../../../primitives/button'
import { RunGlance } from './run-glance'
import type { GlanceStage, GlanceState, GlanceStep } from './types'

const stages = (names: string[], at: number, state: GlanceState): GlanceStage[] =>
  names.map((name, i) => ({
    id: `s${i}`,
    name,
    state: i < at ? 'done' : i === at ? state : 'queued',
  }))
const steps = (entries: [string, GlanceState, string?][]): GlanceStep[] =>
  entries.map(([name, state, took], i) => ({ id: `t${i}`, name, state, took }))

const meta = {
  title: 'Workflows/Components/Run glance',
  component: RunGlance,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-[62rem]">
        <Story />
      </div>
    ),
  ],
  args: {
    stages: stages(['Intake', 'Research', 'Decide', 'Notify'], 2, 'needs'),
    steps: steps([
      ['Check the policy', 'done', '0.4s'],
      ['Approve the refund', 'needs'],
      ['Senior review', 'skipped'],
    ]),
    hrefFor: ({ stageId, stepId }) => `#${stageId}/${stepId ?? ''}`,
    status: (
      <Alert variant="bar" tone="warning" layout="inline" title="Waiting on you">
        Due in 45m
      </Alert>
    ),
    latest: [
      { at: '14:32', step: 'Approve the refund', text: 'Waiting on approval' },
      { at: '14:31', step: 'Research the case', text: 'Refund failed twice in 7 days' },
    ],
    meta: 'Started by Tomás Rivera · v4',
    actions: (
      <ButtonLink variant="primary" size="sm" href="#details">
        Open run details
      </ButtonLink>
    ),
  },
} satisfies Meta<typeof RunGlance>
export default meta
type Story = StoryObj<typeof meta>

/** A short run waiting on you: every stage and step listed. */
export const Default: Story = {}

export const Dark: Story = { globals: { mode: 'dark' } }

/** Twenty stages and nine steps: both lines are windowed around the current position. */
export const Windowed: Story = {
  args: {
    stages: stages(
      Array.from({ length: 20 }, (_, i) => `Stage ${i + 1}`),
      10,
      'running',
    ),
    steps: steps([
      ['Load batch', 'done', '1.2s'],
      ['Normalize', 'done', '0.8s'],
      ['Collect links', 'done', '4.1s'],
      ['Check status codes', 'running'],
      ['Check redirects', 'running'],
      ['Check anchors', 'running'],
      ['Group by page', 'queued'],
      ['Flag broken links', 'queued'],
      ['Save results', 'queued'],
    ]),
    status: (
      <Alert variant="bar" tone="info" layout="inline" title="3 steps running">
        No one needed yet
      </Alert>
    ),
  },
}
