import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DIAGRAM_STAGES } from './workflow-diagram.fixtures'
import { WorkflowDiagram } from './workflow-diagram'

const draw = (props: Partial<Parameters<typeof WorkflowDiagram>[0]> = {}) =>
  render(<WorkflowDiagram stages={DIAGRAM_STAGES} label="Shape" onSelect={() => {}} {...props} />)

describe('WorkflowDiagram', () => {
  it('names every step with its kind, and marks the selected one', () => {
    draw({ selectedId: 'approve' })
    expect(screen.getByRole('group', { name: 'Shape' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Approve the refund · Approval' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('button', { name: 'Senior review · Approval · runs only sometimes' }),
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('picks a step', async () => {
    const onSelect = vi.fn()
    draw({ onSelect })
    await userEvent.click(screen.getByRole('button', { name: /Research the case/ }))
    expect(onSelect).toHaveBeenCalledWith('research')
  })

  it('says where the live run is, and shows its legend only with a run', () => {
    const { unmount } = draw()
    expect(screen.queryByText('Done in the live run')).toBeNull()
    unmount()
    draw({ progress: { done: ['opened'], current: 'approve' } })
    expect(screen.getByRole('button', { name: /the live run is here$/ })).toHaveAccessibleName(
      /Approve the refund/,
    )
    expect(screen.getByText('Done in the live run')).toBeVisible()
  })
})
