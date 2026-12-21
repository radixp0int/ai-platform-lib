import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Select } from '../select'
import { Slider } from '../slider'
import { TextInput } from '../text-input'
import { Textarea } from '../textarea'
import { Field, FieldDescription, FieldError, FieldLabel } from './field'
import { useFieldControl } from './useFieldControl'

type Own = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

// Every control a `Field` can label. A new one is added here, and
// `tests/field-controls.test.ts` fails until it is.
const CONTROLS: Record<string, (own: Own) => ReactElement> = {
  TextInput: (own) => <TextInput {...own} />,
  Textarea: (own) => <Textarea {...own} />,
  Select: (own) => <Select options={[{ value: 'a', label: 'A' }]} {...own} />,
  Slider: (own) => <Slider {...own} />,
}

describe.each(Object.entries(CONTROLS))('%s in a Field', (_name, make) => {
  it('is labelled, described and marked invalid by its field', () => {
    render(
      <Field label="Name" description="As on your card" error="Enter a name">
        {make({})}
      </Field>,
    )
    const control = screen.getByLabelText('Name')
    expect(control).toHaveAttribute('aria-invalid', 'true')
    expect(control).toHaveAccessibleDescription('As on your card Enter a name')
  })

  it('is not marked invalid when the field has no error', () => {
    render(
      <Field label="Name" description="As on your card">
        {make({})}
      </Field>,
    )
    const control = screen.getByLabelText('Name')
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
    expect(control).toHaveAccessibleDescription('As on your card')
  })

  it('keeps what it is given: its own id, its own description, its own say on invalid', () => {
    render(
      <>
        <span id="extra">Extra</span>
        <Field label="Name" description="As on your card" error="Enter a name">
          {make({ id: 'mine', 'aria-describedby': 'extra', 'aria-invalid': false })}
        </Field>
      </>,
    )
    const control = screen.getByLabelText('Name')
    expect(control).toHaveAttribute('id', 'mine')
    expect(control).toHaveAccessibleDescription('Extra As on your card Enter a name')
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('is labelled by parts composed by hand as well', () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        {make({})}
        <FieldDescription>As on your card</FieldDescription>
        <FieldError>Enter a name</FieldError>
      </Field>,
    )
    const control = screen.getByLabelText('Name')
    expect(control).toHaveAccessibleDescription('As on your card Enter a name')
    expect(control).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('group')).toHaveAttribute('data-invalid', 'true')
  })
})

describe('Field label, hint and info', () => {
  it('marks the field invalid, and says so to the whole row, when it has an error', () => {
    render(
      <Field label="Name" error="Enter a name">
        <TextInput />
      </Field>,
    )
    expect(screen.getByRole('group')).toHaveAttribute('data-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
  })

  it('leaves out an empty error', () => {
    render(
      <Field label="Name" error="">
        <TextInput />
      </Field>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('group')).not.toHaveAttribute('data-invalid')
  })

  it('says when a field is optional, in the words it is given', () => {
    const { rerender } = render(
      <Field label="Notes" optional>
        <Textarea />
      </Field>,
    )
    expect(screen.getByText('Optional')).toBeInTheDocument()
    rerender(
      <Field label="Notes" optional="If you like">
        <Textarea />
      </Field>,
    )
    expect(screen.getByText('If you like')).toBeInTheDocument()
  })

  it('puts an "i" beside the label without making it part of the label', () => {
    render(
      <Field label="Temperature" info="Higher is more varied.">
        <TextInput />
      </Field>,
    )
    expect(screen.getByLabelText('Temperature')).toBe(screen.getByRole('textbox'))
    const info = screen.getByRole('button', { name: 'About temperature: Higher is more varied.' })
    expect(info.closest('label')).toBeNull()
  })
})

describe('Field counter', () => {
  afterEach(() => vi.useRealTimers())

  it('draws the figure beside the notes and lists the line in the description', async () => {
    render(
      <Field label="Code" description="Letters only">
        <TextInput maxLength={8} showCount defaultValue="ab" />
      </Field>,
    )
    const input = screen.getByLabelText('Code')
    expect(screen.getByText('2 / 8')).toBeInTheDocument()
    expect(input).toHaveAccessibleDescription('Letters only 6 characters remaining')
    await userEvent.type(input, 'cd')
    expect(screen.getByText('4 / 8')).toBeInTheDocument()
  })

  it('draws it for a field with nothing else to say', () => {
    render(
      <Field label="Code">
        <Textarea maxLength={20} showCount defaultValue="hello" />
      </Field>,
    )
    expect(screen.getByText('5 / 20')).toBeInTheDocument()
  })

  it('is gone with the control', () => {
    const { rerender } = render(
      <Field label="Code">
        <TextInput maxLength={8} showCount defaultValue="ab" />
      </Field>,
    )
    rerender(
      <Field label="Code">
        <TextInput maxLength={8} defaultValue="ab" />
      </Field>,
    )
    expect(screen.queryByText('2 / 8')).toBeNull()
    expect(screen.getByLabelText('Code')).not.toHaveAccessibleDescription()
  })

  it('says what a screen reader hears in the words it is given', () => {
    render(
      <Field label="Code">
        <TextInput
          maxLength={8}
          showCount
          defaultValue="ab"
          countLabel={(left) => `${left} left`}
        />
      </Field>,
    )
    expect(screen.getByLabelText('Code')).toHaveAccessibleDescription('6 left')
  })

  it('speaks the count once typing has paused, not on every key', () => {
    vi.useFakeTimers()
    const { rerender } = render(
      <Field label="Code">
        <TextInput maxLength={10} showCount value="abc" onChange={() => {}} />
      </Field>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('7 characters remaining')
    rerender(
      <Field label="Code">
        <TextInput maxLength={10} showCount value="abcdef" onChange={() => {}} />
      </Field>,
    )
    expect(screen.getByText('6 / 10')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('7 characters remaining')
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('status')).toHaveTextContent('4 characters remaining')
  })
})

describe('a control that tells its Field what is wrong with its own value', () => {
  function Postcode({ problem }: { problem: string | null }) {
    const control = useFieldControl({ problem })
    return (
      <input
        id={control.id}
        aria-invalid={control['aria-invalid']}
        aria-describedby={control['aria-describedby']}
      />
    )
  }

  it('has the field draw it as the error, and marks the control and the row', () => {
    render(
      <Field label="Postcode">
        <Postcode problem="Five digits" />
      </Field>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Five digits')
    expect(screen.getByLabelText('Postcode')).toHaveAccessibleDescription('Five digits')
    expect(screen.getByRole('group')).toHaveAttribute('data-invalid', 'true')
  })

  it('takes it back when the problem is gone', () => {
    const { rerender } = render(
      <Field label="Postcode">
        <Postcode problem="Five digits" />
      </Field>,
    )
    rerender(
      <Field label="Postcode">
        <Postcode problem={null} />
      </Field>,
    )
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('group')).not.toHaveAttribute('data-invalid')
  })

  it('does nothing without a Field, which is the page’s to word', () => {
    render(<Postcode problem="Five digits" />)
    expect(screen.queryByText('Five digits')).toBeNull()
  })
})
