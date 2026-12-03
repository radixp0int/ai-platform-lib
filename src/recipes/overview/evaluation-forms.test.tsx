import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CHAT_SETUP } from './chat-config.fixtures'
import { DEFAULT_EVALUATIONS } from './evaluation-data'
import { EvalCaseForm, EvalSuiteForm, GenerateEvalCases } from './evaluation-forms'

describe('evaluation case form', () => {
  it('requires nonblank questions, expected answers, and criteria', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EvalCaseForm suites={[]} onSave={onSave} onCancel={vi.fn()} />)
    const save = screen.getByRole('button', { name: 'Save test case' })
    expect(save).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Question' }), '   ')
    await user.type(screen.getByRole('textbox', { name: 'Expected answer' }), 'Answer')
    expect(save).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), {
      target: { value: 'Question?' },
    })
    await user.clear(screen.getByRole('textbox', { name: 'Evaluation criterion' }))
    expect(save).toBeDisabled()
    await user.click(save)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('preserves a case identity, trims edited fields, and reports changed suite assignments', async () => {
    const user = userEvent.setup()
    const original = structuredClone(DEFAULT_EVALUATIONS)
    const snapshot = structuredClone(original)
    const onSave = vi.fn()
    render(
      <EvalCaseForm
        testCase={original.cases[0]}
        suites={original.suites}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )
    expect(screen.getByRole('checkbox', { name: 'Policy answers' })).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'Policy answers' }))
    await user.click(screen.getByRole('checkbox', { name: 'Grounding checks' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), {
      target: { value: '  Updated question?  ' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Expected answer' }), {
      target: { value: '  Updated answer  ' },
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'Evaluation criterion' }), {
      target: { value: '  Cite the reference  ' },
    })
    await user.click(screen.getByRole('button', { name: 'Save test case' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith(
      {
        id: 'travel',
        question: 'Updated question?',
        expected: 'Updated answer',
        criterion: 'Cite the reference',
      },
      ['grounding'],
    )
    expect(original).toEqual(snapshot)
  })

  it('cancels without submitting a partial case', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn(),
      onCancel = vi.fn()
    render(<EvalCaseForm suites={[]} onSave={onSave} onCancel={onCancel} />)
    await user.type(screen.getByRole('textbox', { name: 'Question' }), 'Unfinished?')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })
})

describe('evaluation suite form', () => {
  it('cannot save without an available chat configuration', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<EvalSuiteForm cases={[]} configurations={[]} onSave={onSave} onCancel={vi.fn()} />)
    await user.type(screen.getByRole('textbox', { name: 'Suite name' }), 'No config')
    expect(screen.getByRole('button', { name: 'Save suite' })).toBeDisabled()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('validates the threshold and updates selected cases without changing the original suite', async () => {
    const user = userEvent.setup()
    const suite = structuredClone(DEFAULT_EVALUATIONS.suites[0])
    const before = structuredClone(suite)
    const onSave = vi.fn()
    render(
      <EvalSuiteForm
        suite={suite}
        cases={DEFAULT_EVALUATIONS.cases}
        configurations={DEFAULT_CHAT_SETUP.configurations}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('checkbox', { name: DEFAULT_EVALUATIONS.cases[0].question }))
    await user.click(screen.getByRole('checkbox', { name: DEFAULT_EVALUATIONS.cases[2].question }))
    const threshold = screen.getByRole('spinbutton', { name: 'Pass threshold (%)' })
    fireEvent.change(threshold, { target: { value: '101' } })
    await user.click(screen.getByRole('button', { name: 'Save suite' }))
    expect(threshold).toBeInvalid()
    expect(onSave).not.toHaveBeenCalled()
    fireEvent.change(threshold, { target: { value: '85' } })
    await user.click(screen.getByRole('button', { name: 'Save suite' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      ...suite,
      threshold: 85,
      caseIds: ['receipts', 'unknown'],
    })
    expect(suite).toEqual(before)
  })
})

describe('generated evaluation review', () => {
  async function generate() {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onAdd = vi.fn(),
      onCancel = vi.fn()
    render(
      <GenerateEvalCases suites={DEFAULT_EVALUATIONS.suites} onAdd={onAdd} onCancel={onCancel} />,
    )
    await user.type(screen.getByRole('textbox', { name: 'Topic or document' }), 'Expense policy')
    fireEvent.change(screen.getByRole('textbox', { name: 'Reference facts' }), {
      target: { value: 'Receipts must be kept.\nTravel is reimbursable.' },
    })
    await user.click(screen.getByRole('button', { name: 'Generate draft tests' }))
    return { user, onAdd, onCancel }
  }

  it('requires review and submits only selected, complete drafts, with the chosen suite', async () => {
    const { user, onAdd } = await generate()
    expect(onAdd).not.toHaveBeenCalled()
    const first = within(screen.getByRole('region', { name: 'Draft test 1' }))
    fireEvent.change(first.getByRole('textbox', { name: 'Question' }), {
      target: { value: '  Are receipts needed?  ' },
    })
    fireEvent.change(first.getByRole('textbox', { name: 'Expected answer' }), {
      target: { value: '  Keep the receipts.  ' },
    })
    await user.click(screen.getByRole('checkbox', { name: 'Add draft test 2' }))
    await user.click(screen.getByRole('combobox', { name: 'Add to suite' }))
    await user.click(screen.getByRole('option', { name: 'Grounding checks' }))
    await user.click(screen.getByRole('button', { name: 'Add reviewed tests (1)' }))
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(
      [
        expect.objectContaining({
          question: 'Are receipts needed?',
          expected: 'Keep the receipts.',
        }),
      ],
      'grounding',
    )
  })

  it('does not add selected drafts whose question or expected answer is blank', async () => {
    const { user, onAdd } = await generate()
    const first = within(screen.getByRole('region', { name: 'Draft test 1' }))
    await user.clear(first.getByRole('textbox', { name: 'Expected answer' }))
    await user.click(screen.getByRole('checkbox', { name: 'Add draft test 2' }))
    const add = screen.getByRole('button', { name: 'Add reviewed tests (0)' })
    expect(add).toBeDisabled()
    await user.click(add)
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('can go back to its reference facts or cancel without committing drafts', async () => {
    const { user, onAdd, onCancel } = await generate()
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('textbox', { name: 'Topic or document' })).toHaveValue('Expense policy')
    expect(screen.getByRole('textbox', { name: 'Reference facts' })).toHaveValue(
      'Receipts must be kept.\nTravel is reimbursable.',
    )
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onAdd).not.toHaveBeenCalled()
  })
})
