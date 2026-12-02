import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from './field'

describe('Field', () => {
  it('is a group that holds a label, a control and its notes', () => {
    render(
      <Field className="mine" data-invalid>
        <FieldLabel htmlFor="n">Name</FieldLabel>
        <input id="n" />
        <FieldDescription>As on your card</FieldDescription>
        <FieldError>Required</FieldError>
      </Field>,
    )
    expect(screen.getByRole('group')).toHaveClass('mine')
    expect(screen.getByRole('group')).toHaveAttribute('data-invalid', 'true')
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.getByText('As on your card')).toBeInTheDocument()
  })

  it('speaks an error as an alert', () => {
    render(<FieldError className="e">Required</FieldError>)
    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Required')
    expect(error).toHaveClass('e')
    expect(error).toHaveAttribute('aria-live', 'polite')
  })

  it('gives each part a class of the caller’s, and passes a ref on', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <Field ref={ref}>
        <FieldLabel className="l" htmlFor="x">
          Label
        </FieldLabel>
        <FieldDescription className="d">Description</FieldDescription>
      </Field>,
    )
    expect(ref.current).toBe(screen.getByRole('group'))
    expect(screen.getByText('Label')).toHaveClass('l')
    expect(screen.getByText('Description')).toHaveClass('d')
  })

  it('lays fields out in a group', () => {
    const { container } = render(
      <FieldGroup className="g">
        <p>one</p>
      </FieldGroup>,
    )
    expect(container.firstElementChild).toHaveClass('g', 'flex-col')
  })

  it('names a set of fields with a legend, and can disable them together', () => {
    render(
      <FieldSet className="s" disabled>
        <FieldLegend className="lg">Contact</FieldLegend>
        <input aria-label="Email" />
      </FieldSet>,
    )
    expect(screen.getByRole('group', { name: 'Contact' })).toHaveClass('s')
    expect(screen.getByText('Contact')).toHaveClass('lg')
    expect(screen.getByRole('textbox', { name: 'Email' })).toBeDisabled()
  })

  it('draws every part with no class of its own', () => {
    render(
      <>
        <FieldGroup data-testid="g" />
        <FieldSet data-testid="s" />
        <FieldLegend>L</FieldLegend>
        <FieldError>E</FieldError>
        <FieldDescription>D</FieldDescription>
        <FieldLabel>La</FieldLabel>
        <Field data-testid="f" />
      </>,
    )
    for (const id of ['g', 's', 'f']) expect(screen.getByTestId(id)).toBeInTheDocument()
  })
})
