import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StageInspector } from './stage-inspector'
import type { RunDetail } from '../../engine'
import type { StepSeed, StepStatus } from '../types'

describe('StageInspector', () => {
  it('tallies all step states and drills into a selected step', () => {
    const states: StepStatus[] = [
      'running',
      'waiting',
      'failed',
      'done',
      'approved',
      'changes',
      'queued',
      'skipped',
    ]
    const steps: StepSeed<RunDetail>[] = [...states, 'unreported'].map((id, i) => ({
      id,
      title: `Step ${id}`,
      kind: i % 2 ? 'human' : 'tool',
      mono: i % 2 === 0,
      statusLabel: i === 0 ? 'Working' : undefined,
      stageId: 'review',
      x: 0,
      y: 0,
      meta: '',
      detail: { summary: '', rows: [] },
    }))
    const onSelectStep = vi.fn(),
      onClose = vi.fn()
    render(
      <StageInspector
        stage={{ id: 'review', name: 'Review', sub: 'Check everything', status: 'current' }}
        steps={steps}
        statuses={Object.fromEntries(states.map((s) => [s, s]))}
        selectedStepId="running"
        onSelectStep={onSelectStep}
        onClose={onClose}
      />,
    )
    expect(
      screen.getByText(
        '1 running · 1 waiting on a person · 1 failed · 1 done · 1 approved · 1 sent back · 1 queued · 1 skipped',
      ),
    ).toBeInTheDocument()
    const selected = screen.getByRole('button', { name: /Step running/ })
    expect(selected).toHaveAttribute('aria-current', 'true')
    fireEvent.click(selected)
    expect(onSelectStep).toHaveBeenCalledWith('running')
    fireEvent.click(screen.getByRole('button', { name: 'Hide stage details' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
  it.each(['done', 'upcoming'] as const)('handles an empty %s stage', (status) => {
    render(
      <StageInspector
        stage={{ id: 'empty', name: 'Empty stage', sub: '', status }}
        steps={[]}
        statuses={{}}
        selectedStepId={null}
        onSelectStep={vi.fn()}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByText('0 steps')).toBeInTheDocument()
    expect(screen.getByText(status === 'done' ? 'Finished' : 'Not started yet')).toBeInTheDocument()
  })
})
