import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { WorkflowRunRow } from '../workflow-spec'
import { WorkflowRunsTable } from './workflow-runs-table'

const runs: WorkflowRunRow[] = [
  {
    id: 'live',
    name: 'Contract #42',
    startedBy: 'Dana',
    result: 'Waiting on Legal',
    state: 'waiting',
    stagesDone: 1,
    progress: 'Stage 2 of 3 · Approve',
    started: 'Today',
  },
  {
    id: 'done',
    name: 'Contract #41',
    startedBy: 'John',
    result: 'Approved',
    state: 'done',
    stagesDone: 3,
    progress: '3 of 3 complete',
    started: 'Yesterday',
    took: '5 min',
  },
  {
    id: 'stopped',
    name: 'Contract #40',
    startedBy: 'John',
    result: 'Stopped',
    state: 'stopped',
    stagesDone: 0,
    progress: '0 of 3 complete',
    started: 'Monday',
  },
]

describe('WorkflowRunsTable', () => {
  it('links only available traces and exposes results and progress in words', async () => {
    const onShowAll = vi.fn()
    const rowTone = vi.fn((run: WorkflowRunRow) =>
      run.state === 'waiting' ? ('warning' as const) : undefined,
    )
    render(
      <WorkflowRunsTable
        runs={runs}
        stageCount={3}
        total={31}
        hrefFor={(run) => (run.id === 'stopped' ? undefined : `/runs/${run.id}`)}
        rowTone={rowTone}
        onShowAll={onShowAll}
      />,
    )
    const live = screen.getByRole('link', { name: /Contract #42/ })
    expect(live).toHaveAttribute('href', '/runs/live')
    expect(live).toHaveTextContent('Waiting on Legal')
    expect(within(live).getByRole('img', { name: 'Stage 2 of 3 · Approve' })).toBeInTheDocument()
    expect(live).toHaveTextContent('—')
    expect(screen.getByRole('link', { name: /Contract #41/ })).toHaveTextContent('5 min')
    expect(screen.getByText('Contract #40')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Contract #40/ })).not.toBeInTheDocument()
    expect(rowTone).toHaveBeenCalledTimes(3)
    expect(screen.getByText('Showing the latest 3 of 31 runs')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'See all 31 runs' }))
    expect(onShowAll).toHaveBeenCalledOnce()
  })

  it('handles an empty run history without creating trace links', () => {
    render(<WorkflowRunsTable runs={[]} stageCount={3} total={0} hrefFor={() => undefined} />)
    expect(screen.getByRole('region', { name: 'Runs' })).toHaveTextContent(
      'Showing the latest 0 of 0 runs',
    )
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
