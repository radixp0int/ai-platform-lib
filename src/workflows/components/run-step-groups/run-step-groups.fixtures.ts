// A small neutral run for the stories and tests of the run-details components:
// three finished stages, one waiting on a person, a failed step beside it and a
// stage still queued.
import type { RunTrace, TraceStep } from '../run-trace'

const step = (
  s: Pick<TraceStep, 'id' | 'stageId' | 'kind' | 'title' | 'status' | 'summary'> &
    Partial<TraceStep>,
): TraceStep => ({ description: s.summary, input: '—', output: s.summary, ...s })

export const SUPPORT_RUN: RunTrace = {
  id: '6604',
  workflow: 'Support escalation',
  title: 'Case 88231 · failed refund',
  state: 'waiting',
  startedBy: 'Tomás Rivera',
  startedLabel: '2:20 PM',
  elapsed: 900,
  stages: [
    { id: 'intake', name: 'Intake' },
    { id: 'research', name: 'Research' },
    { id: 'decide', name: 'Decide' },
    { id: 'notify', name: 'Notify' },
    { id: 'close', name: 'Close' },
  ],
  steps: [
    step({
      id: 'case-opened',
      stageId: 'intake',
      kind: 'trigger',
      title: 'Case opened',
      status: 'done',
      summary: 'From the help center',
      startedAt: 0,
      duration: 0.2,
    }),
    step({
      id: 'research-the-case',
      stageId: 'research',
      kind: 'agent',
      title: 'Research the case',
      status: 'done',
      summary: 'Refund failed twice in 7 days',
      startedAt: 2,
      duration: 41,
      calls: [
        { id: 'c1', kind: 'tool', label: 'orders.read(88231)', startedAt: 0, duration: 4.2 },
        { id: 'c2', kind: 'model', label: 'Summarize the history', startedAt: 4.5, duration: 30 },
      ],
      usage: { model: 'acme-large', inputTokens: 4200, outputTokens: 600 },
    }),
    step({
      id: 'approve-the-refund',
      stageId: 'decide',
      kind: 'human',
      title: 'Approve the refund',
      status: 'waiting',
      summary: 'Waiting on you',
      startedAt: 44,
      duration: 800,
      assignee: 'You',
      waited: '13m',
      due: 'Today 3:15 PM',
      timeLeft: '45m left',
      notes: [{ heading: 'Agent recommendation', body: 'Refund the order and add a note.' }],
      history: [{ at: '2:21', text: 'Waiting on you' }],
    }),
    step({
      id: 'refunds-precheck',
      stageId: 'notify',
      kind: 'tool',
      title: 'refunds.precheck',
      mono: true,
      status: 'failed',
      summary: 'Returned 503',
      startedAt: 50,
      duration: 3.1,
      retries: '2 of 2',
      failure: 'The refunds service returned 503 three times. The run carries on.',
      calls: [
        {
          id: 'c1',
          kind: 'tool',
          label: 'refunds.precheck → 503',
          startedAt: 0,
          duration: 1,
          failed: true,
        },
      ],
      history: [{ at: '2:22', text: 'Retry 2 of 2 failed' }],
    }),
    step({
      id: 'reply-to-the-customer',
      stageId: 'close',
      kind: 'agent',
      title: 'Reply to the customer',
      status: 'queued',
      summary: 'Queued',
    }),
  ],
}
