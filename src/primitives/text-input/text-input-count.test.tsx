import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { Textarea } from '../textarea'
import { TextInput } from './text-input'

type Make = (maxLength: number, showCount: boolean) => ReactElement

const MAKERS: Array<[string, Make]> = [
  [
    'TextInput',
    (maxLength, showCount) =>
      showCount ? (
        <TextInput aria-label="Bio" maxLength={maxLength} showCount />
      ) : (
        <TextInput aria-label="Bio" maxLength={maxLength} />
      ),
  ],
  [
    'Textarea',
    (maxLength, showCount) =>
      showCount ? (
        <Textarea aria-label="Bio" maxLength={maxLength} showCount />
      ) : (
        <Textarea aria-label="Bio" maxLength={maxLength} />
      ),
  ],
]

describe.each(MAKERS)('%s counter on its own', (_name, make) => {
  it('draws "used / limit" under itself and follows what is typed', async () => {
    render(make(20, true))
    expect(screen.getByText('0 / 20')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox'), 'hello')
    expect(screen.getByText('5 / 20')).toBeInTheDocument()
  })

  it('lets the browser stop typing at the limit, and shows the limit reached', async () => {
    render(make(5, true))
    await userEvent.type(screen.getByRole('textbox'), 'abcdefgh')
    expect(screen.getByRole('textbox')).toHaveValue('abcde')
    expect(screen.getByText('5 / 5')).toBeInTheDocument()
  })

  it('lists the spoken line in its own description', () => {
    render(make(20, true))
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('20 characters remaining')
  })

  it('shows no counter unless asked', () => {
    render(make(10, false))
    expect(screen.queryByText(/\/ 10/)).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('TextInput counter', () => {
  it('counts a value controlled from outside, and warns from nine tenths of the way', () => {
    const { rerender } = render(
      <TextInput aria-label="Bio" showCount maxLength={10} value="123456789" onChange={() => {}} />,
    )
    expect(screen.getByText('9 / 10')).toHaveClass('text-caution')
    rerender(
      <TextInput aria-label="Bio" showCount maxLength={10} value="1234" onChange={() => {}} />,
    )
    expect(screen.getByText('4 / 10')).toHaveClass('text-ink-soft')
  })

  it('turns red and says how many are too many when the value is over the limit', () => {
    render(
      <TextInput aria-label="Bio" showCount maxLength={5} value="abcdefg" onChange={() => {}} />,
    )
    expect(screen.getByText('7 / 5')).toHaveClass('text-danger-fg')
    expect(screen.getByRole('status')).toHaveTextContent('2 characters too many')
  })

  it('still calls the onChange it was given', async () => {
    const seen: string[] = []
    render(
      <TextInput
        aria-label="Bio"
        showCount
        maxLength={10}
        onChange={(event) => seen.push(event.target.value)}
      />,
    )
    await userEvent.type(screen.getByRole('textbox'), 'ab')
    expect(seen).toEqual(['a', 'ab'])
  })
})
