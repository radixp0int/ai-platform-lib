// A small neutral workflow for the diagram's stories and tests.
import type { WorkflowStageSpec, WorkflowStepSpec } from '../workflow-spec'

const step = (
  id: string,
  kind: WorkflowStepSpec['kind'],
  title: string,
  extra: Partial<WorkflowStepSpec> = {},
): WorkflowStepSpec => ({
  id,
  kind,
  title,
  does: title,
  reads: 'The case.',
  handsOn: 'The result.',
  ...extra,
})

export const DIAGRAM_STAGES: WorkflowStageSpec[] = [
  {
    id: 'intake',
    name: 'Intake',
    typicalTime: '0:20',
    purpose: 'Takes the case in.',
    columns: [[step('opened', 'trigger', 'Case opened')]],
  },
  {
    id: 'research',
    name: 'Research',
    typicalTime: '1:40',
    purpose: 'Reads the history.',
    columns: [[step('research', 'agent', 'Research the case')]],
  },
  {
    id: 'decide',
    name: 'Decide',
    typicalTime: '35m',
    purpose: 'A person decides.',
    columns: [
      [step('route', 'decision', 'Route the case')],
      [
        step('approve', 'human', 'Approve the refund'),
        step('senior', 'human', 'Senior review', { sometimes: true }),
      ],
    ],
  },
]
