import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RunSidebar } from './run-sidebar'
import type { RunSidebarProps } from './types'
const props = (): RunSidebarProps => ({
  header: { primary: 'Contract review', secondary: 'Run 42', tertiary: 'Started today' },
  stages: [
    { id: 'intake', name: 'Intake', sub: 'Complete', status: 'done' },
    { id: 'review', name: 'Review', sub: 'In progress', status: 'current' },
    { id: 'finish', name: 'Finish', sub: 'Not started', status: 'upcoming' },
  ],
  needs: [
    { stepId: 'approval', title: 'Approve contract', sub: 'Due today' },
    { stepId: 'other', title: 'Check terms', sub: 'Buyer review' },
  ],
  selectedStageId: 'intake',
  selectedStepId: 'approval',
  onSelectStage: vi.fn(),
  onSelectStep: vi.fn(),
  variants: [
    { id: 'loan-review', label: 'Vendor review', blurb: 'Reviews vendors' },
    { id: 'incident-triage', label: 'Incident response', blurb: 'Handles incidents' },
  ],
  variantId: 'loan-review',
  onVariantChange: vi.fn(),
  onCollapse: vi.fn(),
})
describe('RunSidebar', () => {
  it('selects stages and approvals independently and allows stage folding and workflow switching', () => {
    const p = props(),
      onToggleFold = vi.fn()
    render(<RunSidebar {...p} foldedStageIds={['finish']} onToggleFold={onToggleFold} />)
    expect(screen.getByText('Reviews vendors')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Intake.*Complete/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: /Review.*In progress/ }))
    expect(p.onSelectStage).toHaveBeenCalledWith('review')
    fireEvent.click(screen.getByRole('button', { name: /Approve contract/ }))
    expect(p.onSelectStep).toHaveBeenCalledWith('approval')
    fireEvent.click(screen.getByRole('button', { name: 'Show Finish on the canvas' }))
    expect(onToggleFold).toHaveBeenCalledWith('finish')
    expect(screen.getByText('2 of 3 shown')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: 'Workflow' }), {
      target: { value: 'incident-triage' },
    })
    expect(p.onVariantChange).toHaveBeenCalledWith('incident-triage')
    fireEvent.click(screen.getByRole('button', { name: 'Collapse run panel' }))
    expect(p.onCollapse).toHaveBeenCalledOnce()
  })
  it('shows recent runs and returns to stages after opening one', () => {
    const p = props(),
      onOpenRecent = vi.fn()
    render(
      <RunSidebar
        {...p}
        recent={[
          { id: 'active', title: 'Current run', sub: 'Contract A', state: 'waiting' },
          {
            id: 'next',
            title: 'Other run',
            sub: 'Contract B',
            state: 'waiting',
            trailing: '2h left',
          },
          { id: 'running', title: 'Running run', sub: 'Contract C', state: 'running' },
          { id: 'idle', title: 'Finished run', sub: 'Contract D', state: 'idle' },
        ]}
        activeId="active"
        onOpenRecent={onOpenRecent}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Recent/ }))
    fireEvent.click(screen.getByRole('button', { name: /Other run/ }))
    expect(onOpenRecent).toHaveBeenCalledWith('next')
    expect(screen.getByRole('tab', { name: /Stages/ })).toHaveAttribute('aria-selected', 'true')
  })
  it('handles no variants, needs or recent runs, and optional recent callbacks', () => {
    const p = props(),
      { rerender } = render(
        <RunSidebar {...p} variants={[]} needs={[]} selectedStageId={null} selectedStepId={null} />,
      )
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.getByText('Nothing waiting on you in this run.')).toBeInTheDocument()
    rerender(
      <RunSidebar
        {...p}
        variantId="missing"
        recent={[{ id: 'a', title: 'A run', sub: 'Old run', state: 'idle' }]}
      />,
    )
    fireEvent.click(screen.getByRole('tab', { name: /Recent/ }))
    fireEvent.click(screen.getByRole('button', { name: /A run/ }))
    expect(screen.getByRole('tab', { name: /Stages/ })).toHaveAttribute('aria-selected', 'true')
  })
})
