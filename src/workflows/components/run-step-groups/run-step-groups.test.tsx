import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RunStepGroups } from './run-step-groups'
import { SUPPORT_RUN } from './run-step-groups.fixtures'
import type { RunStepGroupsProps } from './types'

const list = (props: Partial<RunStepGroupsProps> = {}) =>
  render(
    <RunStepGroups
      trace={SUPPORT_RUN}
      selectedId="approve-the-refund"
      onSelect={() => {}}
      {...props}
    />,
  )

const header = (stage: string) => {
  const heading = within(screen.getByRole('region', { name: stage })).getByRole('heading')
  return within(heading).getByRole('button')
}
const stepButton = (title: string) => screen.queryByRole('button', { name: new RegExp(title) })

describe('RunStepGroups', () => {
  it('takes the heading level its page needs', () => {
    list({ headingLevel: 2 })
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('folds finished and queued stages, and leaves the waiting and failed ones open', () => {
    list()
    expect(header('Intake')).toHaveAttribute('aria-expanded', 'false')
    expect(header('Research')).toHaveAttribute('aria-expanded', 'false')
    expect(header('Close')).toHaveAttribute('aria-expanded', 'false')
    expect(header('Decide')).toHaveAttribute('aria-expanded', 'true')
    expect(header('Notify')).toHaveAttribute('aria-expanded', 'true')
    expect(stepButton('Research the case')).toBeNull()
    expect(screen.getByText('2 finished stages folded')).toBeVisible()
  })

  it('a header opens its stage, and Expand all opens every one', async () => {
    list()
    await userEvent.click(header('Research'))
    expect(stepButton('Research the case')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    expect(stepButton('Case opened')).toBeVisible()
    expect(stepButton('Reply to the customer')).toBeVisible()
  })

  it('keeps a stage the reader opened when they pick a step in it', async () => {
    const trace = { trace: SUPPORT_RUN, onSelect: () => {} }
    const { rerender } = render(<RunStepGroups {...trace} selectedId="approve-the-refund" />)
    await userEvent.click(header('Intake'))
    rerender(<RunStepGroups {...trace} selectedId="case-opened" />)
    expect(header('Intake')).toHaveAttribute('aria-expanded', 'true')
  })

  it('lets a stage be folded after Expand all, and shows it again on a selection', async () => {
    const trace = { trace: SUPPORT_RUN, onSelect: () => {} }
    const { rerender } = render(<RunStepGroups {...trace} selectedId="approve-the-refund" />)
    await userEvent.click(screen.getByRole('button', { name: 'Expand all' }))
    await userEvent.click(header('Intake'))
    expect(header('Intake')).toHaveAttribute('aria-expanded', 'false')
    rerender(<RunStepGroups {...trace} selectedId="case-opened" />)
    expect(header('Intake')).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens the stage a link points at', () => {
    list({ openStageId: 'research' })
    expect(header('Research')).toHaveAttribute('aria-expanded', 'true')
  })

  it('picks a step, and marks the selected one as pressed', async () => {
    const onSelect = vi.fn()
    list({ onSelect })
    expect(stepButton('Approve the refund')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(stepButton('refunds.precheck')!)
    expect(onSelect).toHaveBeenCalledWith('refunds-precheck')
  })

  it('counts each filter and narrows to it, opening whatever holds a match', async () => {
    const onFilterChange = vi.fn()
    list({ onFilterChange })
    const filters = within(screen.getByRole('group', { name: 'Show' }))
    expect(filters.getByRole('button', { name: 'All 5' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(filters.getByRole('button', { name: 'Done 2' }))
    expect(onFilterChange).toHaveBeenCalledWith('done')
    expect(stepButton('Case opened')).toBeVisible()
    expect(stepButton('Research the case')).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Decide' })).toBeNull()
  })

  it('searches by step name, and offers to clear when nothing matches', async () => {
    list()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a step' }), 'reply')
    expect(stepButton('Reply to the customer')).toBeVisible()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find a step' }), 'zzz')
    expect(screen.getByText(/No steps match/)).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Clear the filters' }))
    expect(stepButton('Approve the refund')).toBeVisible()
  })

  it('says who a step waits on in the host’s words, and how long is left', () => {
    list({ waitingLabel: () => 'Waiting on Dana W.' })
    expect(header('Decide')).toHaveTextContent('Waiting on Dana W.')
    expect(stepButton('Approve the refund')).toHaveTextContent('45m left')
  })
})
