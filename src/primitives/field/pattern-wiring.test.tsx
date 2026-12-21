import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import type { ReactElement, Ref } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { TextInput } from '../text-input'
import { Textarea } from '../textarea'
import { Field } from './field'

type Own = {
  pattern?: string
  title?: string
  required?: boolean
  value?: string
  defaultValue?: string
  'aria-invalid'?: boolean
  ref?: Ref<HTMLInputElement & HTMLTextAreaElement>
  onChange?: (event: { target: { value: string } }) => void
  onBlur?: () => void
  onInvalid?: () => void
}
type Make = (own: Own) => ReactElement

// Every control that takes a `pattern`. The two are held to the same behaviour:
// an input gets it from the browser, a textarea from `usePattern`, and a person
// (or a wizard) cannot tell which.
const CONTROLS: Record<string, Make> = {
  TextInput: (own) => <TextInput aria-label="Code" {...own} />,
  Textarea: (own) => <Textarea aria-label="Code" {...own} />,
}

const CODE = '[A-Z]{3}'

/** A control the page owns the value of, as a form does. */
function Controlled({ make, start, ...own }: { make: Make; start: string } & Own) {
  const [value, setValue] = useState(start)
  return make({ ...own, value, onChange: (event) => setValue(event.target.value) })
}

describe.each(Object.entries(CONTROLS))('%s with a pattern', (_name, make) => {
  const open = (own: Own = { pattern: CODE }) => {
    const user = userEvent.setup()
    const view = render(
      <>
        {make(own)}
        <button type="button">After</button>
      </>,
    )
    const control = screen.getByLabelText('Code') as HTMLInputElement | HTMLTextAreaElement
    const leave = () => user.tab()
    return { user, control, leave, ...view }
  }

  it('puts the pattern on the element, where a wizard looks for it', () => {
    const { control } = open()
    expect(control).toHaveAttribute('pattern', CODE)
  })

  it('accepts a value that matches the whole pattern, and an empty one', async () => {
    const { user, control } = open()
    expect(control.validity.valid).toBe(true)
    await user.type(control, 'ABC')
    expect(control.validity.valid).toBe(true)
    expect(control.checkValidity()).toBe(true)
    await user.clear(control)
    expect(control.validity.valid).toBe(true)
  })

  it('rejects a value that does not match, through the platform validity', async () => {
    const { user, control } = open()
    await user.type(control, 'AB')
    expect(control.validity.valid).toBe(false)
    expect(control.checkValidity()).toBe(false)
    expect(control.matches(':invalid')).toBe(true)
  })

  it('rejects a value that only matches in part', async () => {
    const { user, control } = open()
    await user.type(control, 'ABCD')
    expect(control.checkValidity()).toBe(false)
  })

  it('does not mark a half-typed value wrong, and marks it once the person leaves', async () => {
    const { user, control, leave } = open()
    await user.type(control, 'AB')
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
    await leave()
    expect(control).toHaveAttribute('aria-invalid', 'true')
  })

  it('stops marking as soon as the value is right, and marks again if it goes wrong', async () => {
    const { user, control, leave } = open()
    await user.type(control, 'AB')
    await leave()
    expect(control).toHaveAttribute('aria-invalid', 'true')

    await user.type(control, 'C')
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
    expect(control.validity.valid).toBe(true)

    await user.type(control, 'D')
    expect(control).toHaveAttribute('aria-invalid', 'true')
  })

  it('marks itself when asked to report, without having been left', async () => {
    const { user, control } = open()
    await user.type(control, 'AB')
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
    // What a form does to every control when it is checked: the control hears `invalid`.
    act(() => {
      control.checkValidity()
    })
    expect(control).toHaveAttribute('aria-invalid', 'true')
  })

  it('does not mark a valid or empty control that was left', async () => {
    const { user, control, leave } = open()
    await leave()
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
    await user.click(control)
    await user.type(control, 'ABC')
    await leave()
    expect(control).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('follows a value the page owns as the person types', async () => {
    render(<Controlled make={make} start="AB" pattern={CODE} />)
    const control = screen.getByLabelText('Code') as HTMLInputElement | HTMLTextAreaElement
    expect(control.checkValidity()).toBe(false)

    await userEvent.type(control, 'C')
    expect(control.checkValidity()).toBe(true)
  })

  it('follows a value the page changes from outside, such as a reset draft', () => {
    const view = render(make({ pattern: CODE, value: 'zzz', onChange: vi.fn() }))
    const control = screen.getByLabelText('Code') as HTMLInputElement | HTMLTextAreaElement
    expect(control.checkValidity()).toBe(false)

    view.rerender(make({ pattern: CODE, value: 'ZZZ', onChange: vi.fn() }))
    expect(control.checkValidity()).toBe(true)
    view.rerender(make({ pattern: CODE, value: 'zzz', onChange: vi.fn() }))
    expect(control.checkValidity()).toBe(false)
  })

  it('follows the pattern when it changes, and lets go of it when it is taken away', () => {
    const view = render(make({ pattern: CODE, value: 'abc', onChange: vi.fn() }))
    const control = screen.getByLabelText('Code') as HTMLInputElement | HTMLTextAreaElement
    expect(control.checkValidity()).toBe(false)

    view.rerender(make({ pattern: '[a-z]{3}', value: 'abc', onChange: vi.fn() }))
    expect(control.checkValidity()).toBe(true)

    view.rerender(make({ pattern: CODE, value: 'abc', onChange: vi.fn() }))
    expect(control.checkValidity()).toBe(false)

    view.rerender(make({ value: 'abc', onChange: vi.fn() }))
    expect(control.checkValidity()).toBe(true)
    expect(control.validity.customError).toBe(false)
  })

  it('ignores a pattern that is not a valid expression', async () => {
    const { user, control } = open({ pattern: '(' })
    await user.type(control, 'anything')
    expect(control.checkValidity()).toBe(true)
  })

  it('is not asked anything of an empty value unless it is required', async () => {
    const { control, rerender } = open({ pattern: CODE })
    expect(control.checkValidity()).toBe(true)
    rerender(make({ pattern: CODE, required: true }))
    expect(control.checkValidity()).toBe(false)
  })

  it('is never marked, and its validity never touched, without a pattern', async () => {
    const { user, control, leave } = open({})
    await user.type(control, 'anything at all')
    await leave()
    expect(control).not.toHaveAttribute('aria-invalid')
    expect(control.checkValidity()).toBe(true)
    expect(control.validity.customError).toBe(false)
  })

  it('leaves the last word on invalid to the page', async () => {
    const { user, control, leave } = open({ pattern: CODE, 'aria-invalid': false })
    await user.type(control, 'AB')
    await leave()
    expect(control).toHaveAttribute('aria-invalid', 'false')
    // The platform still says it is wrong, so a wizard still holds the step.
    expect(control.checkValidity()).toBe(false)
  })

  it('still calls the change, blur and invalid handlers it was given', async () => {
    const onChange = vi.fn()
    const onBlur = vi.fn()
    const onInvalid = vi.fn()
    const { user, control, leave } = open({ pattern: CODE, onChange, onBlur, onInvalid })
    await user.type(control, 'AB')
    expect(onChange).toHaveBeenCalledTimes(2)
    await leave()
    expect(onBlur).toHaveBeenCalledTimes(1)
    act(() => {
      control.checkValidity()
    })
    expect(onInvalid).toHaveBeenCalledTimes(1)
  })

  it('still hands its element to the ref it was given', () => {
    const ref = createRef<HTMLInputElement & HTMLTextAreaElement>()
    const seen = vi.fn()
    const { unmount } = render(make({ pattern: CODE, ref }))
    expect(ref.current).toBe(screen.getByLabelText('Code'))
    unmount()
    expect(ref.current).toBeNull()

    render(make({ pattern: CODE, ref: seen }))
    expect(seen).toHaveBeenCalledWith(screen.getByLabelText('Code'))
  })

  it('shows the mark inside a Field without disturbing what the field wrote for it', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Field label="Code" description="Three capital letters">
          {make({ pattern: CODE })}
        </Field>
        <button type="button">After</button>
      </>,
    )
    const control = screen.getByLabelText('Code')
    await user.type(control, 'AB')
    await user.tab()
    expect(control).toHaveAttribute('aria-invalid', 'true')
    expect(control).toHaveAccessibleDescription('Three capital letters')
  })

  it('does not mark a field the page has already marked invalid any less', async () => {
    const user = userEvent.setup()
    render(
      <Field label="Code" error="Enter a code">
        {make({ pattern: CODE })}
      </Field>,
    )
    const control = screen.getByLabelText('Code')
    expect(control).toHaveAttribute('aria-invalid', 'true')
    await user.type(control, 'ABC')
    // The page's error is the page's to clear; a matching value does not remove it.
    expect(control).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('a textarea, which has no pattern of its own', () => {
  it('says why it is wrong in the browser words, using its title when it has one', async () => {
    const user = userEvent.setup()
    render(<Textarea aria-label="Code" pattern={CODE} title="Three capital letters" />)
    const area = screen.getByLabelText('Code') as HTMLTextAreaElement
    await user.type(area, 'ab')
    expect(area.validationMessage).toBe('Three capital letters')
    expect(area.validity.customError).toBe(true)
    await user.clear(area)
    await user.type(area, 'ABC')
    expect(area.validationMessage).toBe('')
  })

  it('has a message even without a title, since an empty one would mean valid', async () => {
    const user = userEvent.setup()
    render(<Textarea aria-label="Code" pattern={CODE} />)
    const area = screen.getByLabelText('Code') as HTMLTextAreaElement
    await user.type(area, 'ab')
    expect(area.validationMessage).not.toBe('')
    expect(area.validity.valid).toBe(false)
  })
})
