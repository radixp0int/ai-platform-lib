import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SUPPORT_RUN } from '../run-step-groups/run-step-groups.fixtures'
import { TraceInspector } from './trace-inspector'
import type { TraceInspectorProps } from './types'

const step = (id: string) => SUPPORT_RUN.steps.find((s) => s.id === id)!
const inspect = (id: string, props: Partial<TraceInspectorProps> = {}) =>
  render(<TraceInspector step={step(id)} stageName="Decide" runId="6604" {...props} />)
const NAMES = ['Summary', 'Trace', 'Input and output', 'Raw span']
const tabs = () => NAMES.filter((name) => screen.queryByRole('tab', { name }))

describe('TraceInspector, Summary and facts', () => {
  it('opens a step with notes on Summary, and leaves Trace out when it made no calls', () => {
    inspect('approve-the-refund', { defaultTab: 'summary' })
    expect(tabs()).toEqual(['Summary', 'Input and output', 'Raw span'])
    expect(screen.getByRole('heading', { name: 'Agent recommendation' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'History' })).toBeVisible()
  })

  it('keeps Trace, and drops Summary, for a step with only calls', () => {
    inspect('research-the-case', { defaultTab: 'summary' })
    expect(tabs()).toEqual(['Trace', 'Input and output', 'Raw span'])
    expect(screen.getByRole('tab', { name: 'Trace' })).toHaveAttribute('aria-selected', 'true')
  })

  it('shows a person step’s waiting time, assignee and due date', () => {
    inspect('approve-the-refund')
    for (const text of ['Waiting', '13m', 'Assigned to', 'You', 'Due', 'Today 3:15 PM']) {
      expect(screen.getByText(text, { exact: true })).toBeVisible()
    }
  })

  it('shows a system call’s tool and retries', () => {
    inspect('refunds-precheck')
    expect(screen.getByText('Retries')).toBeVisible()
    expect(screen.getByText('2 of 2')).toBeVisible()
  })

  it('leaves the failure to the host’s action bar when it gives one', async () => {
    const { unmount } = inspect('refunds-precheck')
    expect(screen.getByText(/returned 503 three times/)).toBeVisible()
    unmount()
    inspect('refunds-precheck', { actions: <button type="button">Retry step</button> })
    expect(screen.queryByText(/returned 503 three times/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Retry step' })).toBeVisible()
    await userEvent.click(screen.getByRole('tab', { name: 'Summary' }))
    expect(screen.getByText('Retry 2 of 2 failed')).toBeVisible()
  })

  it('takes the host’s status words and context line, led by the step’s kind', () => {
    inspect('approve-the-refund', {
      statusLabel: 'Needs you',
      context: 'Decide · step 1 of 1',
    })
    expect(screen.getByText('Needs you')).toBeVisible()
    expect(screen.getByText('Decide · step 1 of 1')).toBeVisible()
    expect(screen.getByText('Approval')).toBeVisible()
  })
})
