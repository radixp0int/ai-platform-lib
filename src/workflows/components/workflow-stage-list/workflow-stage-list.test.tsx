import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { WorkflowStageSpec, WorkflowStepSpec } from '../workflow-spec'
import { WorkflowStageList } from './workflow-stage-list'
import { WorkflowStepCard } from '../workflow-step-card'

const first: WorkflowStepSpec = {
  id: 'read',
  kind: 'tool',
  title: 'Read request',
  does: 'Loads the request.',
  reads: 'Request',
  handsOn: 'Record',
  io: {
    inputs: [{ name: 'request', type: 'text', from: { run: 'request' } }],
    outputs: [{ name: 'record', type: 'object' }],
  },
  facts: [['System', 'CRM']],
}
const next: WorkflowStepSpec = {
  id: 'approve',
  kind: 'human',
  title: 'Approve request',
  does: 'Checks the record.',
  reads: 'Record',
  handsOn: 'Decision',
  sometimes: true,
  note: 'High value',
  io: {
    inputs: [{ name: 'record', type: 'object', from: { step: 'read', output: 'record' } }],
    outputs: [],
  },
}
const stages: WorkflowStageSpec[] = [
  {
    id: 'intake',
    name: 'Intake',
    purpose: 'Collect the request.',
    typicalTime: '0:30',
    columns: [[first]],
  },
  {
    id: 'review',
    name: 'Review',
    purpose: 'Decide whether to proceed.',
    typicalTime: '2h',
    columns: [[next]],
  },
]

describe('WorkflowStageList', () => {
  it('opens individual stages, resolves input sources, and expands and collapses all', () => {
    render(<WorkflowStageList stages={stages} timeNote="Typical time" />)
    expect(screen.queryByText(first.does)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Intake.*1 step/ }))
    expect(screen.getByText(first.does)).toBeInTheDocument()
    expect(screen.getByText('From the run’s inputs')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Intake.*1 step/ }))
    expect(screen.queryByText(first.does)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(screen.getByText('From Read request')).toBeInTheDocument()
    expect(screen.getByText('Sometimes')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }))
    expect(screen.queryByText(next.does)).not.toBeInTheDocument()
  })
  it('respects initially open stages and falls back to missing step identifiers', () => {
    render(
      <WorkflowStageList
        stages={[
          {
            ...stages[1],
            columns: [
              [
                {
                  ...next,
                  io: {
                    inputs: [
                      { name: 'record', type: 'text', from: { step: 'unknown', output: 'record' } },
                    ],
                    outputs: [],
                  },
                },
              ],
            ],
          },
        ]}
        defaultOpenIds={['review']}
      />,
    )
    expect(screen.getByText('From unknown')).toBeInTheDocument()
  })
})

describe('WorkflowStepCard', () => {
  it.each(['card', 'panel'] as const)(
    'shows typed dependencies and facts in %s layout',
    (layout) => {
      render(
        <WorkflowStepCard
          step={{ ...first, sometimes: true }}
          layout={layout}
          stage="Intake"
          actions={<button>Inspect</button>}
        />,
      )
      expect(screen.getByRole('heading', { name: first.title })).toBeInTheDocument()
      expect(screen.getByText('From the run’s inputs')).toBeInTheDocument()
      expect(screen.getByText('CRM')).toBeInTheDocument()
      expect(screen.getByText('record')).toBeInTheDocument()
      if (layout === 'panel')
        expect(screen.getByRole('button', { name: 'Inspect' })).toBeInTheDocument()
    },
  )
  it('explains steps without inputs or outputs and resolves named upstream steps', () => {
    const { rerender } = render(
      <WorkflowStepCard step={{ ...next, io: undefined, facts: [] }} layout="panel" />,
    )
    expect(screen.getByText('Nothing: it starts the run.')).toBeInTheDocument()
    expect(screen.getByText('Nothing new: it sends what it was given.')).toBeInTheDocument()
    rerender(<WorkflowStepCard step={next} layout="panel" titleOf={() => 'Load record'} />)
    expect(screen.getByText('From Load record')).toBeInTheDocument()
  })
})
