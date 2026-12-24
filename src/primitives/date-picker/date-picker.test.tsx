import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { DateRange } from '../date-field'
import { DatePicker } from './date-picker'
import { formatDate, parseDate } from './date-value'
import type { DatePickerProps } from './types'

// react-datepicker draws each day as a grid cell named "Choose …" or "Not available …".
const day = (name: RegExp) => screen.getByRole('gridcell', { name })
const surface = () => document.querySelector('.ui-date-picker') as HTMLElement
// The month is also spoken through a live region, so its text appears twice.
const month = () => surface().querySelector('span.font-bold')!

function Single(props: Partial<DatePickerProps> & { start?: string | null }) {
  const [value, setValue] = useState<string | null>(props.start ?? '2026-03-15')
  return (
    <DatePicker
      label="Start date"
      {...(props as object)}
      mode="single"
      value={value}
      onValueChange={(v) => {
        setValue(v)
        ;(props as { onValueChange?: (v: string | null) => void }).onValueChange?.(v)
      }}
    />
  )
}

function Range(props: Partial<DatePickerProps> & { start?: DateRange }) {
  const [value, setValue] = useState<DateRange>(props.start ?? { from: null, to: null })
  return (
    <DatePicker
      label="Period"
      {...(props as object)}
      mode="range"
      value={value}
      onValueChange={(v) => {
        setValue(v)
        ;(props as { onValueChange?: (v: DateRange) => void }).onValueChange?.(v)
      }}
    />
  )
}

describe('DatePicker single', () => {
  it('is a group named by its label, on the month of its value', () => {
    render(<Single />)
    expect(screen.getAllByRole('group', { name: 'Start date' })[0]).toBe(surface())
    expect(month()).toHaveTextContent('March 2026')
    expect(day(/March 15th, 2026/)).toHaveAttribute('aria-selected', 'true')
  })

  it('reports the date chosen, as YYYY-MM-DD', async () => {
    const onChange = vi.fn()
    render(<Single onValueChange={onChange} />)
    await userEvent.click(day(/March 20th, 2026/))
    expect(onChange).toHaveBeenCalledWith('2026-03-20')
  })

  it('steps between months', async () => {
    render(<Single />)
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }))
    expect(month()).toHaveTextContent('April 2026')
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(month()).toHaveTextContent('February 2026')
  })

  it('takes its own words for the month buttons, and a month in another language', () => {
    render(
      <Single
        labels={{ previousMonth: 'Mes anterior', nextMonth: 'Mes siguiente' }}
        displayLocale="es"
      />,
    )
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeInTheDocument()
    expect(month().textContent).toMatch(/marzo/i)
  })

  it('cannot reach a day outside its limits, nor a month beyond them', async () => {
    render(<Single min="2026-03-10" max="2026-03-20" />)
    expect(day(/March 5th, 2026/)).toHaveAttribute('aria-disabled', 'true')
    expect(day(/March 25th, 2026/)).toHaveAttribute('aria-disabled', 'true')
    expect(day(/March 12th, 2026/)).not.toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled()
  })

  it('shows no selection for a value it cannot read', () => {
    render(<Single start="not-a-date" />)
    expect(screen.queryByRole('gridcell', { selected: true })).not.toBeInTheDocument()
  })

  it('does nothing when disabled', async () => {
    const onChange = vi.fn()
    render(<Single disabled onValueChange={onChange} />)
    expect(surface()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(day(/March 20th, 2026/))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled()
  })

  it('takes a class', () => {
    render(<Single className="mine" />)
    expect(surface()).toHaveClass('mine')
  })
})

describe('DatePicker apply mode', () => {
  it('keeps a choice to itself until Apply is pressed', async () => {
    const onChange = vi.fn()
    render(<Single commitMode="apply" onValueChange={onChange} />)
    await userEvent.click(day(/March 20th, 2026/))
    expect(day(/March 20th, 2026/)).toHaveAttribute('aria-selected', 'true')
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith('2026-03-20')
  })

  it('discards the edit on Cancel, and says so', async () => {
    const onCancel = vi.fn()
    render(<Single commitMode="apply" onCancel={onCancel} />)
    await userEvent.click(day(/March 20th, 2026/))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(day(/March 15th, 2026/)).toHaveAttribute('aria-selected', 'true')
  })

  it('cannot apply an incomplete or out-of-range choice', async () => {
    render(<Single commitMode="apply" start="" />)
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })

  it('cannot apply a date outside the limits', () => {
    render(<Single commitMode="apply" start="2026-03-25" max="2026-03-20" />)
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })

  it('takes its own words for the buttons, and locks them when disabled', () => {
    render(<Single commitMode="apply" disabled labels={{ apply: 'Done', cancel: 'Never mind' }} />)
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Never mind' })).toBeDisabled()
  })

  it('forgets an edit when the value is changed from outside', async () => {
    const { rerender } = render(
      <DatePicker
        label="D"
        mode="single"
        value="2026-03-15"
        onValueChange={() => {}}
        commitMode="apply"
      />,
    )
    await userEvent.click(day(/March 20th, 2026/))
    expect(day(/March 20th, 2026/)).toHaveAttribute('aria-selected', 'true')
    rerender(
      <DatePicker
        label="D"
        mode="single"
        value="2026-03-18"
        onValueChange={() => {}}
        commitMode="apply"
      />,
    )
    expect(day(/March 18th, 2026/)).toHaveAttribute('aria-selected', 'true')
  })
})

describe('DatePicker range', () => {
  it('shows a start and an end, or the words for them', () => {
    render(<Range />)
    expect(screen.getByLabelText('Start date')).toHaveTextContent('Start date')
    expect(screen.getByLabelText('End date')).toHaveTextContent('End date')
  })

  it('shows the dates of a range as words', () => {
    render(<Range start={{ from: '2026-03-10', to: '2026-03-20' }} />)
    expect(screen.getByLabelText('Start date')).toHaveTextContent('Mar 10, 2026')
    expect(screen.getByLabelText('End date')).toHaveTextContent('Mar 20, 2026')
  })

  it('reports the whole range once the end is chosen', async () => {
    const onChange = vi.fn()
    render(<Range start={{ from: '2026-03-10', to: null }} onValueChange={onChange} />)
    await userEvent.click(day(/March 20th, 2026/))
    expect(onChange).toHaveBeenLastCalledWith({ from: '2026-03-10', to: '2026-03-20' })
    expect(screen.getByLabelText('End date')).toHaveTextContent('Mar 20, 2026')
  })

  it('applies a complete range, in order, and not before', async () => {
    const onChange = vi.fn()
    render(
      <DatePicker
        label="Period"
        mode="range"
        value={{ from: '2026-03-10', to: '2026-03-20' }}
        onValueChange={onChange}
        commitMode="apply"
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledWith({ from: '2026-03-10', to: '2026-03-20' })
  })

  it('cannot apply a range that runs backwards, or has an end missing', () => {
    const { rerender } = render(
      <DatePicker
        label="Period"
        mode="range"
        value={{ from: '2026-03-20', to: '2026-03-10' }}
        onValueChange={() => {}}
        commitMode="apply"
      />,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
    rerender(
      <DatePicker
        label="Period"
        mode="range"
        value={{ from: '2026-03-10', to: null }}
        onValueChange={() => {}}
        commitMode="apply"
      />,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled()
  })
})

describe('date-value', () => {
  it('reads a calendar date, in local time', () => {
    const date = parseDate('2026-03-15')!
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2026, 2, 15, 0,
    ])
  })

  it.each([null, undefined, '', 'abc', '2026-3-5', '2026-02-30', '2026-13-01'])(
    'does not read %s',
    (value) => {
      expect(parseDate(value)).toBeNull()
    },
  )

  it('writes a date back as YYYY-MM-DD, padded', () => {
    expect(formatDate(new Date(2026, 2, 5))).toBe('2026-03-05')
    expect(formatDate(new Date(2026, 11, 25))).toBe('2026-12-25')
  })

  it('writes nothing for no date or a broken one', () => {
    expect(formatDate(null)).toBeNull()
    expect(formatDate(new Date(Number.NaN))).toBeNull()
  })
})
