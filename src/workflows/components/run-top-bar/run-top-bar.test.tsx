import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunTopBar } from './run-top-bar'
import type { RunTopBarProps } from './types'

function setup(props: Partial<RunTopBarProps> = {}) {
  const handlers = {
    onControl: vi.fn(),
    onToggleDetails: vi.fn(),
    onToggleLog: vi.fn(),
    onShowRunPanel: vi.fn(),
  }
  const view = render(
    <RunTopBar
      title="Vendor onboarding"
      waitingCount={0}
      phase="running"
      detailsOpen={false}
      logOpen={false}
      {...handlers}
      {...props}
    />,
  )
  return { ...handlers, ...view }
}

describe('RunTopBar trail', () => {
  it('names the run as a heading, after “Workflows”', () => {
    setup()
    expect(screen.getByRole('heading', { level: 1, name: 'Vendor onboarding' })).toBeInTheDocument()
    expect(screen.getByText('Workflows')).toBeInTheDocument()
  })

  it('makes “Workflows” and the title links when told where they go', () => {
    setup({ parentHref: '/workflows', titleHref: '/workflows/vendor' })
    expect(screen.getByRole('link', { name: 'Workflows' })).toHaveAttribute('href', '/workflows')
    expect(screen.getByRole('link', { name: 'Vendor onboarding' })).toHaveAttribute(
      'href',
      '/workflows/vendor',
    )
  })

  it('says what the run waits on, in the singular and the plural', () => {
    const { rerender } = setup({ waitingCount: 1 })
    expect(screen.getByText('Waiting on 1 approval')).toBeInTheDocument()
    rerender(
      <RunTopBar
        title="T"
        waitingCount={3}
        phase="running"
        detailsOpen={false}
        logOpen={false}
        onControl={() => {}}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    expect(screen.getByText('Waiting on 3 approvals')).toBeInTheDocument()
    expect(screen.getByText('3 approvals')).toBeInTheDocument()
  })

  it('shows a status in place of the waiting pill, in the tone it names', () => {
    setup({ waitingCount: 2, status: { label: 'Failed at portal.notify', tone: 'failed' } })
    expect(screen.getByText('Failed at portal.notify')).toBeInTheDocument()
    expect(screen.queryByText(/Waiting on/)).not.toBeInTheDocument()
    expect(screen.getByText('Failed at portal.notify')).toHaveClass('bg-danger-solid/12')
  })

  it('has no pill when there is nothing to say', () => {
    setup()
    expect(screen.queryByText(/approval|Failed/)).not.toBeInTheDocument()
  })
})

describe('RunTopBar controls', () => {
  it('opens the log, and shows when it is open', async () => {
    const { onToggleLog, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Run log' }))
    expect(onToggleLog).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Run log' })).toHaveAttribute('aria-pressed', 'false')
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="running"
        detailsOpen={false}
        logOpen
        onControl={() => {}}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Run log' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('pauses a running run, and resumes a paused one', async () => {
    const { onControl, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Pause run' }))
    expect(onControl).toHaveBeenLastCalledWith('pause')
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="paused"
        detailsOpen={false}
        logOpen={false}
        onControl={onControl}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Resume run' }))
    expect(onControl).toHaveBeenLastCalledWith('resume')
  })

  it('cannot pause a run that is over', () => {
    const { rerender } = setup({ phase: 'finished' })
    expect(screen.getByRole('button', { name: 'Pause run' })).toBeDisabled()
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="failed"
        detailsOpen={false}
        logOpen={false}
        onControl={() => {}}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Pause run' })).toBeDisabled()
  })

  it('restarts the run, under the name it is given', async () => {
    const { onControl, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Restart run' }))
    expect(onControl).toHaveBeenLastCalledWith('restart')
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="finished"
        restartLabel="Run again"
        detailsOpen={false}
        logOpen={false}
        onControl={onControl}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Run again' })).toBeInTheDocument()
  })

  it('shows and hides the step details, saying which it will do', async () => {
    const { onToggleDetails, rerender } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Show step details' }))
    expect(onToggleDetails).toHaveBeenCalledTimes(1)
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="running"
        detailsOpen
        logOpen={false}
        onControl={() => {}}
        onToggleDetails={onToggleDetails}
        onToggleLog={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: 'Hide step details' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('RunTopBar layout', () => {
  it('has a button to bring back the run panel only when it is collapsed, in the bar', async () => {
    const { onShowRunPanel, rerender } = setup()
    expect(screen.queryByRole('button', { name: 'Show run panel' })).not.toBeInTheDocument()
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="running"
        runPanelOpen={false}
        onShowRunPanel={onShowRunPanel}
        detailsOpen={false}
        logOpen={false}
        onControl={() => {}}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show run panel' }))
    expect(onShowRunPanel).toHaveBeenCalledTimes(1)
  })

  it('is the 72px bar, or the slim navy band, with a view switch in the middle', () => {
    const { container, rerender } = setup({ viewSwitch: <span>Canvas | Details</span> })
    expect(container.firstElementChild).toHaveClass('h-[72px]', 'pl-6')
    expect(screen.getByText('Canvas | Details')).toBeInTheDocument()
    rerender(
      <RunTopBar
        title="T"
        waitingCount={0}
        phase="running"
        variant="band"
        viewSwitch={<span>Canvas | Details</span>}
        detailsOpen={false}
        logOpen={false}
        onControl={() => {}}
        onToggleDetails={() => {}}
        onToggleLog={() => {}}
      />,
    )
    expect(container.firstElementChild).toHaveClass('h-[52px]', 'bg-brand-900', 'pl-3.5')
    expect(screen.getByText('Canvas | Details').parentElement).toHaveClass('justify-self-center')
  })

  it('never offers the run panel button in the band, collapsed or not', () => {
    setup({ variant: 'band', runPanelOpen: false })
    expect(screen.queryByRole('button', { name: 'Show run panel' })).not.toBeInTheDocument()
  })
})
