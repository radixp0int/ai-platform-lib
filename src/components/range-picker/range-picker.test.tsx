import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RangePicker } from './range-picker'

const base = {
  label: 'When',
  options: [{ value: 'any', label: 'Any time' }],
  value: 'any',
  fields: 'pair' as const,
}

const open = async (range: { from: string; to: string }, extra = {}) => {
  const onRangeChange = vi.fn()
  render(
    <RangePicker
      {...base}
      range={range}
      onValueChange={() => {}}
      onRangeChange={onRangeChange}
      {...extra}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Custom range' }))
  await userEvent.click(screen.getByRole('button', { name: 'Apply' }))
  return onRangeChange
}

describe('RangePicker', () => {
  it('keeps the range editor open after picking the From date so To can be picked', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onRangeChange = vi.fn()
    render(
      <RangePicker
        {...base}
        range={{ from: '2026-11-02', to: '2026-11-15' }}
        onValueChange={() => {}}
        onRangeChange={onRangeChange}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Custom range' }))
    let calendars = screen.getAllByRole('button', { name: 'Open calendar' })
    await user.click(calendars[0])
    await user.click(await screen.findByRole('gridcell', { name: /November 5th, 2026/ }))
    expect(screen.getByRole('dialog', { name: 'Custom date range' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'From' })).toHaveValue('Nov 5, 2026')
    calendars = screen.getAllByRole('button', { name: 'Open calendar' })
    await user.click(calendars[1])
    await user.click(await screen.findByRole('gridcell', { name: /November 20th, 2026/ }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onRangeChange).toHaveBeenCalledExactlyOnceWith({ from: '2026-11-05', to: '2026-11-20' })
  })

  it('reports a range that is in order and inside its bounds', async () => {
    const range = { from: '2026-11-02', to: '2026-11-15' }
    const reported = await open(range, { min: '2026-10-26', max: '2026-11-29' })
    expect(reported).toHaveBeenCalledExactlyOnceWith(range)
  })

  it('refuses a range outside the bounds', async () => {
    const reported = await open(
      { from: '2026-10-01', to: '2026-11-15' },
      { min: '2026-10-26', max: '2026-11-29' },
    )
    expect(reported).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Pick dates from Oct 26 to Nov 29.')
  })

  it('puts the host’s rule before its own', async () => {
    const reported = await open(
      { from: '2026-11-15', to: '2026-11-02' },
      { validate: () => 'Too short.' },
    )
    expect(reported).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Too short.')
  })
})
