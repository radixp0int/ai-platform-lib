import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RunGlance } from './run-glance'
import type { GlanceState } from './types'

const states: GlanceState[] = ['done', 'needs', 'waiting', 'running', 'failed', 'queued', 'skipped']
describe('RunGlance', () => {
  it.each(states)('shows accessible %s stages and steps and their destinations', (state) => {
    render(
      <RunGlance
        stages={[{ id: 'review', name: 'Review', state }]}
        steps={[{ id: 'check', name: 'Check request', state }]}
        hrefFor={({ stageId, stepId }) => `/runs/${stageId}${stepId ? `/${stepId}` : ''}`}
        latest={[{ at: '0:12', step: 'Check', text: 'Record received' }]}
        status={<p>Run status</p>}
        meta="Started by you"
        actions={<button>Open run</button>}
      />,
    )
    expect(within(screen.getByRole('list', { name: 'Stages' })).getByRole('link')).toHaveAttribute(
      'href',
      '/runs/review',
    )
    expect(within(screen.getByRole('list', { name: 'Steps' })).getByRole('link')).toHaveAttribute(
      'href',
      '/runs/review/check',
    )
    expect(screen.getByText('Record received')).toBeInTheDocument()
    expect(screen.getByText('Started by you')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open run' })).toBeInTheDocument()
  })
  it('summarizes long runs around their current position', () => {
    const stages = Array.from({ length: 15 }, (_, i) => ({
      id: `s${i}`,
      name: `Stage ${i}`,
      state: (i < 7 ? 'done' : i === 7 ? 'running' : 'queued') as GlanceState,
    }))
    const steps = Array.from({ length: 15 }, (_, i) => ({
      id: `t${i}`,
      name: `Task ${i}`,
      state: (i < 7 ? 'done' : i === 7 ? 'running' : 'queued') as GlanceState,
      took: i < 7 ? '0.4s' : undefined,
    }))
    render(<RunGlance stages={stages} steps={steps} />)
    expect(screen.getByText(/stages done/)).toBeInTheDocument()
    expect(screen.getAllByText(/\+\d+ more/).length).toBeGreaterThan(0)
    expect(screen.getByText('Stage 7')).toBeInTheDocument()
    expect(screen.getByText('Task 7')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
  it('renders an empty run without inventing a current stage', () => {
    render(<RunGlance stages={[]} steps={[]} />)
    expect(screen.getByRole('list', { name: 'Stages' })).toBeEmptyDOMElement()
    expect(screen.queryByRole('list', { name: 'Steps' })).not.toBeInTheDocument()
  })
})
