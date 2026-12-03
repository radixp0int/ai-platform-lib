import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { NavigateHandler } from '../../../primitives/link'
import type { WorkflowPanelItem } from './types'
import { WorkflowsPanel } from './workflows-panel'

const workflows: WorkflowPanelItem[] = [
  { id: 'contract', name: 'Contract review', status: 'needs', now: 'Waiting on you' },
  { id: 'import', name: 'Document import', status: 'failed', now: 'Upload' },
  { id: 'legal', name: 'Legal review', status: 'waiting', now: 'Waiting on Legal' },
  { id: 'sync', name: 'Source sync', status: 'running', now: 'Fetching documents' },
  { id: 'report', name: 'Monthly report', status: 'idle' },
]
const hrefFor = (id: string) => `/workflows/${id}`

describe('WorkflowsPanel', () => {
  it('groups live states and marks the current workflow with a navigable destination', async () => {
    const onNavigate = vi.fn<NavigateHandler>((_href, event) => event.preventDefault())
    render(
      <WorkflowsPanel
        workflows={workflows}
        hrefFor={hrefFor}
        allHref="/workflows"
        currentId="contract"
        onNavigate={onNavigate}
      />,
    )
    for (const label of ['Needs you', 'Waiting on someone', 'Running', 'Idle']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    expect(screen.getByRole('link', { name: /All workflows/ })).toHaveTextContent(
      '5 workflows · 1 need you',
    )
    const current = screen.getByRole('link', { name: /Contract review/ })
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current).toHaveAttribute('href', '/workflows/contract')
    expect(screen.getByRole('link', { name: /Document import/ })).toHaveTextContent(
      'Failed: Upload',
    )
    expect(screen.getByRole('link', { name: /Monthly report/ })).toHaveTextContent('No live run')
    await userEvent.click(current)
    expect(onNavigate).toHaveBeenCalledWith('/workflows/contract', expect.anything())
  })

  it('searches case-insensitively, reports no match, and restores groups when cleared', async () => {
    const user = userEvent.setup()
    render(<WorkflowsPanel workflows={workflows} hrefFor={hrefFor} allHref="/workflows" />)
    const search = screen.getByRole('searchbox', { name: 'Find a workflow' })
    await user.type(search, '  REVIEW ')
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.queryByText('Needs you')).not.toBeInTheDocument()
    await user.clear(search)
    await user.type(search, 'absent')
    expect(screen.getByText('No workflow called “absent”.')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    await user.clear(search)
    expect(screen.getByText('Needs you')).toBeInTheDocument()
  })

  it('omits empty groups and the attention count when no workflows need the user', () => {
    render(
      <WorkflowsPanel
        workflows={[workflows[4]]}
        hrefFor={hrefFor}
        allHref="/workflows"
        allCurrent
      />,
    )
    expect(screen.getByRole('link', { name: /All workflows/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: /All workflows/ })).not.toHaveTextContent('need you')
    expect(screen.queryByText('Needs you')).not.toBeInTheDocument()
    expect(screen.queryByText('Running')).not.toBeInTheDocument()
  })
})
