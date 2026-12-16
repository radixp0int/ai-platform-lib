import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CHAT_SETUP } from './chat-config.fixtures'
import { DEFAULT_EVALUATIONS, type EvaluationSetup } from './evaluation-data'
import { OverviewEvaluations } from './overview-evaluations'

// Keep the native dialog lifecycle; jsdom only needs its top-layer methods stubbed.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
  }
})

function setup(overrides: Partial<EvaluationSetup> = {}) {
  const value = { ...structuredClone(DEFAULT_EVALUATIONS), ...overrides }
  const onChange = vi.fn()
  const view = render(
    <OverviewEvaluations
      setup={value}
      configurations={DEFAULT_CHAT_SETUP.configurations}
      onChange={onChange}
    />,
  )
  return { value, onChange, ...view, user: userEvent.setup({ pointerEventsCheck: 0 }) }
}

describe('evaluation table relationships', () => {
  it('queues a run with a suite/config snapshot and no fabricated results or score', async () => {
    const { value, onChange, user } = setup()
    const before = structuredClone(value)
    await user.click(screen.getByRole('button', { name: 'Queue evaluation' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Queue evaluation' })).getByRole('button', {
        name: 'Queue run',
      }),
    )
    expect(onChange).toHaveBeenCalledOnce()
    const next: EvaluationSetup = onChange.mock.calls[0][0]
    expect(next.runs).toHaveLength(value.runs.length + 1)
    expect(next.runs[0]).toMatchObject({
      suiteName: 'Policy answers',
      configurationName: 'Policy assistant',
      status: 'queued',
      testCount: 2,
      results: [],
    })
    expect(next.runs[0]).not.toHaveProperty('score')
    expect(next.runs.slice(1)).toEqual(value.runs)
    expect(value).toEqual(before)
  })

  it.each([
    ['an empty suite', { ...DEFAULT_EVALUATIONS.suites[0], caseIds: [] }],
    [
      'an unavailable configuration',
      { ...DEFAULT_EVALUATIONS.suites[0], configurationId: 'missing' },
    ],
  ])('does not queue a run for %s', async (_name, suite) => {
    const { onChange, user } = setup({ suites: [suite] })
    await user.click(screen.getByRole('button', { name: 'Queue evaluation' }))
    const queue = within(screen.getByRole('dialog', { name: 'Queue evaluation' }))
    expect(queue.getByRole('button', { name: 'Queue run' })).toBeDisabled()
    await user.click(queue.getByRole('button', { name: 'Queue run' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('moves a case between suites without removing unrelated tests or mutating the input', async () => {
    const { value, onChange, user } = setup()
    const before = structuredClone(value)
    const table = within(screen.getByRole('table', { name: 'Evaluation test cases' }))
    await user.click(table.getByRole('button', { name: `Edit for ${value.cases[0].question}` }))
    const form = within(screen.getByRole('dialog', { name: 'Edit test case' }))
    await user.click(form.getByRole('checkbox', { name: 'Policy answers' }))
    await user.click(form.getByRole('checkbox', { name: 'Grounding checks' }))
    await user.click(form.getByRole('button', { name: 'Save test case' }))
    const next: EvaluationSetup = onChange.mock.calls[0][0]
    expect(next.cases.map((item) => item.id)).toEqual(value.cases.map((item) => item.id))
    expect(next.suites.find((suite) => suite.id === 'policy')!.caseIds).toEqual(['receipts'])
    expect(next.suites.find((suite) => suite.id === 'grounding')!.caseIds).toEqual([
      'unknown',
      'sources',
      'travel',
    ])
    expect(value).toEqual(before)
  })

  it('keeps historical expected/actual answers unchanged when a case is edited', async () => {
    const { value, onChange, rerender, user } = setup()
    const originalExpected = value.cases[0].expected
    await user.click(
      within(screen.getByRole('table', { name: 'Evaluation test cases' })).getByRole('button', {
        name: `Edit for ${value.cases[0].question}`,
      }),
    )
    const edit = within(screen.getByRole('dialog', { name: 'Edit test case' }))
    fireEvent.change(edit.getByRole('textbox', { name: 'Expected answer' }), {
      target: { value: 'A different expected answer.' },
    })
    await user.click(edit.getByRole('button', { name: 'Save test case' }))
    const next: EvaluationSetup = onChange.mock.calls[0][0]
    expect(next.cases[0].expected).toBe('A different expected answer.')
    expect(next.runs).toEqual(value.runs)
    rerender(
      <OverviewEvaluations
        setup={next}
        configurations={DEFAULT_CHAT_SETUP.configurations}
        onChange={onChange}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'View results for eval-204' }))
    const results = within(screen.getByRole('dialog', { name: 'Results · Policy answers' }))
    expect(results.getAllByText(originalExpected)).toHaveLength(2)
    expect(results.queryByText('A different expected answer.')).not.toBeInTheDocument()
    expect(results.getByText('Submit receipts within 60 days.')).toBeInTheDocument()
  })
})
