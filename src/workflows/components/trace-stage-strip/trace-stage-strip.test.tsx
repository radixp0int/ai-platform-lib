import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TraceStageSummary } from '../run-trace'
import { TraceStageStrip } from './trace-stage-strip'

const STAGES: TraceStageSummary[] = [
  {
    id: 'intake',
    name: 'Intake',
    state: 'done',
    stateLabel: 'Done',
    stepCount: 2,
    duration: 12.4,
    marks: ['done', 'approved'],
  },
  {
    id: 'review',
    name: 'Review',
    state: 'queued',
    stateLabel: 'Not started',
    stepCount: 1,
    marks: ['queued'],
  },
]

describe('TraceStageStrip', () => {
  it('is a group named Stages, with a button for each stage', () => {
    render(<TraceStageStrip stages={STAGES} selectedId="intake" onSelect={vi.fn()} />)
    expect(screen.getByRole('group', { name: 'Stages' })).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('names the group as it is told, and takes a class', () => {
    render(
      <TraceStageStrip
        stages={STAGES}
        selectedId="intake"
        onSelect={vi.fn()}
        label="Run stages"
        className="mt-4"
      />,
    )
    expect(screen.getByRole('group', { name: 'Run stages' })).toHaveClass('mt-4')
  })

  it('says each stage’s state, how many steps it has and, when begun, how long it took', () => {
    render(<TraceStageStrip stages={STAGES} selectedId="intake" onSelect={vi.fn()} />)
    const intake = screen.getByRole('button', { name: /Intake/ })
    expect(intake).toHaveTextContent('Done')
    expect(intake).toHaveTextContent('2 steps · 12.4s')
    const review = screen.getByRole('button', { name: /Review/ })
    expect(review).toHaveTextContent('1 step')
    expect(review).not.toHaveTextContent('·')
  })

  it('presses the selected stage’s button and no other', () => {
    render(<TraceStageStrip stages={STAGES} selectedId="review" onSelect={vi.fn()} />)
    expect(screen.getByRole('button', { name: /Review/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Intake/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('draws a bar for each step, by its status, and hides them from a screen reader', () => {
    render(<TraceStageStrip stages={STAGES} selectedId="intake" onSelect={vi.fn()} />)
    const bars = (name: RegExp) => [
      ...screen.getByRole('button', { name }).querySelectorAll('[aria-hidden] > span'),
    ]
    expect(bars(/Intake/).map((b) => b.className)).toEqual([
      expect.stringContaining('bg-accent'),
      expect.stringContaining('bg-accent'),
    ])
    expect(bars(/Review/)[0]).toHaveClass('border-dashed')
  })

  it('keeps a selected stage that has not started readable, rather than in the quiet colour', () => {
    const { rerender } = render(
      <TraceStageStrip stages={STAGES} selectedId="intake" onSelect={vi.fn()} />,
    )
    expect(screen.getByText('Not started')).toHaveClass('text-ink-soft')
    rerender(<TraceStageStrip stages={STAGES} selectedId="review" onSelect={vi.fn()} />)
    expect(screen.getByText('Not started')).toHaveClass('text-ink')
  })

  it('reports the stage that is picked', async () => {
    const onSelect = vi.fn()
    render(<TraceStageStrip stages={STAGES} selectedId="intake" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /Review/ }))
    expect(onSelect).toHaveBeenCalledWith('review')
  })
})
