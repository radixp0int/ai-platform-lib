import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { IoCell } from '../../engine/io'
import { StepInputsOutputs } from './step-inputs-outputs'

const cell = (name: string, change: Partial<IoCell> = {}): IoCell => ({
  name,
  type: 'text',
  value: 'A value',
  ready: true,
  ...change,
})

describe('StepInputsOutputs', () => {
  it('draws nothing for a step that reads and produces nothing', () => {
    const { container } = render(<StepInputsOutputs io={{ inputs: [], outputs: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('lists inputs and outputs, each as a row with its name, type and value', () => {
    render(
      <StepInputsOutputs
        io={{ inputs: [cell('filing')], outputs: [cell('verdict', { value: 'Pass' })] }}
      />,
    )
    const inputs = screen.getByRole('list', { name: 'Inputs' })
    expect(within(inputs).getByText('filing')).toBeInTheDocument()
    expect(within(inputs).getByText('text')).toBeInTheDocument()
    expect(within(inputs).getByText('A value')).toBeInTheDocument()
    expect(
      within(screen.getByRole('list', { name: 'Outputs' })).getByText('Pass'),
    ).toBeInTheDocument()
  })

  it('leaves out a list that has no rows', () => {
    render(<StepInputsOutputs io={{ inputs: [], outputs: [cell('verdict')] }} />)
    expect(screen.queryByRole('list', { name: 'Inputs' })).toBeNull()
    expect(screen.getByRole('list', { name: 'Outputs' })).toBeInTheDocument()
  })

  it('says where an input comes from, and not for an output', () => {
    render(
      <StepInputsOutputs
        io={{ inputs: [cell('filing', { source: 'Intake' })], outputs: [cell('verdict')] }}
      />,
    )
    expect(screen.getByText('From Intake')).toBeInTheDocument()
    expect(screen.getAllByText(/^From /)).toHaveLength(1)
  })

  it('sets a value the run has not reached in the quiet italic, and a ready one strong', () => {
    render(
      <StepInputsOutputs
        io={{
          inputs: [cell('filing', { value: 'Filed' })],
          outputs: [cell('verdict', { value: 'Not produced yet', ready: false })],
        }}
      />,
    )
    expect(screen.getByText('Filed')).toHaveClass('font-semibold')
    expect(screen.getByText('Filed')).not.toHaveClass('italic')
    expect(screen.getByText('Not produced yet')).toHaveClass('italic')
  })
})
