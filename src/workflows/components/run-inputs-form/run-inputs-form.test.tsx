import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { RunInputSpec } from '../../engine/wireProtocol'
import { RunInputsForm } from './run-inputs-form'

const spec = (name: string, type: RunInputSpec['type'], required = false): RunInputSpec => ({
  name,
  type,
  required,
  description: `${name} help`,
})

describe('RunInputsForm', () => {
  it('waits until submit to explain missing fields, and sends corrected answers', () => {
    const onSubmit = vi.fn()
    render(
      <RunInputsForm
        inputs={[spec('company_name', 'text', true), spec('term', 'number', true)]}
        onSubmit={onSubmit}
      />,
    )
    expect(screen.queryByText('Fill this in to start the run.')).not.toBeInTheDocument()
    expect(screen.getByText('2 required fields left')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Company name'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getAllByText('Fill this in to start the run.')).toHaveLength(2)
    expect(screen.getByLabelText('Company name')).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(screen.getByLabelText('Company name'), { target: { value: 'Acme' } })
    expect(screen.getByText('1 required field left')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onSubmit).toHaveBeenCalledWith({ company_name: 'Acme', term: '12' })
    expect(screen.queryByText('Fill this in to start the run.')).not.toBeInTheDocument()
  })

  it('sends typed values, file names and booleans without losing initial answers', () => {
    const onSubmit = vi.fn(),
      onCancel = vi.fn()
    const inputs = [
      spec('amount', 'money'),
      spec('references', 'list'),
      spec('terms', 'object'),
      spec('document', 'file'),
      spec('notify', 'boolean'),
    ]
    render(
      <RunInputsForm
        inputs={inputs}
        initialValues={{ existing: 'kept' }}
        onSubmit={onSubmit}
        onCancel={onCancel}
        submitLabel="Review"
      />,
    )
    expect(screen.getByLabelText('Amount')).toHaveAttribute('inputmode', 'decimal')
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '500' } })
    fireEvent.change(screen.getByPlaceholderText('One per line'), { target: { value: 'A\nB' } })
    fireEvent.change(screen.getByLabelText('Terms'), { target: { value: '{"limit":2}' } })
    const file = screen.getByLabelText('Document')
    const choose = vi.spyOn(file, 'click')
    fireEvent.click(screen.getByRole('button', { name: 'Choose file' }))
    expect(choose).toHaveBeenCalled()
    fireEvent.change(file, { target: { files: [new File(['test'], 'request.pdf')] } })
    expect(screen.getByText('request.pdf')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'Notify' }))
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(onSubmit).toHaveBeenLastCalledWith({
      existing: 'kept',
      amount: '500',
      references: 'A\nB',
      terms: '{"limit":2}',
      document: 'request.pdf',
      notify: 'true',
    })
    fireEvent.click(screen.getByRole('switch', { name: 'Notify' }))
    fireEvent.change(file, { target: { files: [] } })
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(onSubmit.mock.lastCall?.[0]).toMatchObject({ notify: '', document: '' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('lets optional choices be cleared and required choices and people be picked', () => {
    const onSubmit = vi.fn()
    render(
      <RunInputsForm
        inputs={[
          { ...spec('priority', 'choice'), options: ['High', 'Low'] },
          { ...spec('reviewer', 'person', true), options: ['Dana'] },
          spec('empty', 'choice'),
        ]}
        onSubmit={onSubmit}
      />,
    )
    fireEvent.click(screen.getByRole('combobox', { name: 'Priority' }))
    fireEvent.click(screen.getByRole('option', { name: 'High' }))
    fireEvent.click(screen.getByRole('combobox', { name: 'Priority' }))
    fireEvent.click(screen.getByRole('option', { name: 'None' }))
    fireEvent.click(screen.getByRole('combobox', { name: 'Reviewer' }))
    expect(screen.queryByRole('option', { name: 'None' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: 'Dana' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onSubmit).toHaveBeenCalledWith({ priority: '', reviewer: 'Dana' })
  })

  it('can start without fields and blocks repeat submissions while busy', () => {
    const onSubmit = vi.fn()
    const { rerender, container } = render(<RunInputsForm inputs={[]} onSubmit={onSubmit} />)
    expect(screen.getByText('This workflow needs nothing to start.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start run' }))
    expect(onSubmit).toHaveBeenCalledWith({})
    rerender(<RunInputsForm inputs={[]} busy onSubmit={onSubmit} />)
    expect(screen.getByRole('button', { name: 'Starting…' })).toBeDisabled()
    fireEvent.submit(container.querySelector('form')!)
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
