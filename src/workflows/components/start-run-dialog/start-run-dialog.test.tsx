import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { StartRunDialog } from './start-run-dialog'
import type { StartableWorkflow } from './types'
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
const workflows: StartableWorkflow[] = [
  {
    id: 'review',
    name: 'Review',
    inputs: [{ name: 'request', type: 'text', required: true, description: 'Request name' }],
    defaults: { request: 'Default request' },
  },
  { id: 'notify', name: 'Notify', inputs: [] },
]
describe('StartRunDialog', () => {
  it('starts the chosen workflow and resets inputs when switching workflows', () => {
    const onStart = vi.fn(),
      onOpenChange = vi.fn()
    render(
      <StartRunDialog
        open
        onOpenChange={onOpenChange}
        workflows={workflows}
        workflowId="missing"
        onStart={onStart}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Start a workflow' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Request'), { target: { value: 'Edited request' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onStart).toHaveBeenCalledWith('review', { request: 'Edited request' })
    fireEvent.click(screen.getByRole('combobox', { name: 'Workflow' }))
    fireEvent.click(screen.getByRole('option', { name: 'Notify' }))
    expect(screen.queryByLabelText('Request')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onStart).toHaveBeenLastCalledWith('notify', {})
    fireEvent.click(screen.getByRole('combobox', { name: 'Workflow' }))
    fireEvent.click(screen.getByRole('option', { name: 'Review' }))
    expect(screen.getByLabelText('Request')).toHaveValue('Default request')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
  it('shows a failed start and a successful start with a way into the live run', () => {
    const onStart = vi.fn(),
      onOpenRun = vi.fn(),
      onOpenChange = vi.fn()
    const { rerender } = render(
      <StartRunDialog
        open
        workflows={[workflows[0]]}
        onStart={onStart}
        onOpenRun={onOpenRun}
        onOpenChange={onOpenChange}
        error="Server refused"
        busy
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Start Review' })).toBeInTheDocument()
    expect(screen.getByText('Server refused')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Starting…' })).toBeDisabled()
    rerender(
      <StartRunDialog
        open
        workflows={workflows}
        workflowId="review"
        started
        onStart={onStart}
        onOpenRun={onOpenRun}
        onOpenChange={onOpenChange}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Open live run' }))
    expect(onOpenRun).toHaveBeenCalledWith('review')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
  it('handles an empty workflow list and success without a live-run handler', () => {
    const { rerender } = render(
      <StartRunDialog open workflows={[]} onStart={vi.fn()} onOpenChange={vi.fn()} />,
    )
    expect(screen.queryByRole('button', { name: 'Start run' })).not.toBeInTheDocument()
    rerender(
      <StartRunDialog open workflows={[]} started onStart={vi.fn()} onOpenChange={vi.fn()} />,
    )
    expect(screen.queryByRole('button', { name: 'Open live run' })).not.toBeInTheDocument()
  })
})
