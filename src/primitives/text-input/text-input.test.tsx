import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TextInput } from './text-input'

const shell = () => screen.getByRole('textbox').parentElement!

describe('TextInput', () => {
  it('is a medium field in the line colour', () => {
    render(<TextInput aria-label="Name" />)
    expect(shell()).toHaveClass('h-9', 'border-line')
  })

  it.each([
    ['sm', 'h-8'],
    ['md', 'h-9'],
    ['lg', 'h-11'],
  ] as const)('has a %s size', (size, cls) => {
    render(<TextInput aria-label="Name" size={size} />)
    expect(shell()).toHaveClass(cls)
  })

  it('draws an icon, a prefix and a suffix around the field', () => {
    render(
      <TextInput
        aria-label="Name"
        icon={<svg data-testid="icon" />}
        prefix={<em>to:</em>}
        suffix={<kbd>⌘K</kbd>}
      />,
    )
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByText('to:')).toBeInTheDocument()
    expect(screen.getByText('⌘K')).toBeInTheDocument()
  })

  it('hands its input to a ref, takes a class and typing', async () => {
    const ref = createRef<HTMLInputElement>()
    render(<TextInput aria-label="Name" ref={ref} className="mine" />)
    await userEvent.type(screen.getByRole('textbox'), 'Ada')
    expect(ref.current?.value).toBe('Ada')
    expect(shell()).toHaveClass('mine')
  })

  it('can keep its focus ring inside', () => {
    render(<TextInput aria-label="Name" focusRing="inset" />)
    expect(shell().className).toContain('focus-within:inset-ring-3')
  })

  it('dims and ignores the pointer when disabled, and tints when read-only', () => {
    const { rerender } = render(<TextInput aria-label="Name" disabled />)
    expect(shell()).toHaveClass('pointer-events-none', 'opacity-40')
    rerender(<TextInput aria-label="Name" readOnly />)
    expect(shell()).toHaveClass('bg-tint/5')
  })
})

describe('TextInput clear button', () => {
  it('shows only when there is a value and a way to clear it', async () => {
    const onClear = vi.fn()
    const { rerender } = render(
      <TextInput
        aria-label="Name"
        value=""
        onChange={() => {}}
        onClear={onClear}
        clearLabel="Clear"
      />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(
      <TextInput
        aria-label="Name"
        value="Ada"
        onChange={() => {}}
        onClear={onClear}
        clearLabel="Clear name"
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear name' }))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button')).toHaveAttribute('title', 'Clear name')
  })

  it('has nothing to clear without a value prop, or without onClear', () => {
    const { rerender } = render(
      <TextInput aria-label="Name" onClear={() => {}} clearLabel="Clear" />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    rerender(<TextInput aria-label="Name" value="Ada" onChange={() => {}} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('cannot be pressed when the field is disabled or read-only', () => {
    const props = {
      'aria-label': 'Name',
      value: 'Ada',
      onChange: () => {},
      onClear: () => {},
      clearLabel: 'Clear',
    }
    const { rerender } = render(<TextInput {...props} disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
    rerender(<TextInput {...props} readOnly />)
    expect(screen.getByRole('button')).toBeDisabled()
    rerender(<TextInput {...props} />)
    expect(screen.getByRole('button')).toBeEnabled()
  })
})

describe('TextInput validation', () => {
  it('is invalid when aria-invalid says so, as a boolean or a string', () => {
    const { rerender } = render(<TextInput aria-label="Name" aria-invalid />)
    expect(shell()).toHaveClass('border-danger')
    rerender(<TextInput aria-label="Name" aria-invalid="true" />)
    expect(shell()).toHaveClass('border-danger')
  })

  it('marks a valid field in words as well as in colour', () => {
    render(<TextInput aria-label="Name" validationState="valid" validationMessage="Looks good" />)
    expect(shell()).toHaveClass('border-success')
    expect(screen.getByRole('status')).toHaveTextContent('Looks good')
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Looks good')
    expect(shell().querySelector('[aria-hidden="true"] svg')).toBeInTheDocument()
  })

  it('keeps the caller’s description beside the validation message', () => {
    render(
      <>
        <p id="hint">At least 3 letters</p>
        <TextInput
          aria-label="Name"
          aria-describedby="hint"
          validationState="valid"
          validationMessage="Looks good"
        />
      </>,
    )
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('At least 3 letters Looks good')
  })

  it('takes its own mark, or none', () => {
    const { rerender } = render(
      <TextInput
        aria-label="Name"
        validationState="valid"
        validationMessage="ok"
        validationIcon={<b data-testid="mark" />}
      />,
    )
    expect(screen.getByTestId('mark')).toBeInTheDocument()
    rerender(
      <TextInput
        aria-label="Name"
        validationState="valid"
        validationMessage="ok"
        validationIcon={false}
      />,
    )
    expect(shell().querySelector('[aria-hidden="true"]')).toBeNull()
  })

  it('is invalid, not valid, when it is both', () => {
    render(
      <TextInput
        aria-label="Name"
        aria-invalid
        validationState="valid"
        validationMessage="Looks good"
      />,
    )
    expect(shell()).toHaveClass('border-danger')
    expect(shell()).not.toHaveClass('border-success')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
