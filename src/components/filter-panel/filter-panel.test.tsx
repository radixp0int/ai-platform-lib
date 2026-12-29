import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FilterPanel } from './filter-panel'

it('keeps multi-selection when more options arrive than the presentation threshold', () => {
  const onChange = vi.fn()
  render(
    <FilterPanel
      fields={[
        {
          id: 'account',
          label: 'Accounts',
          type: 'options',
          value: ['1'],
          onValueChange: onChange,
          selectThreshold: 3,
          options: Array.from({ length: 12 }, (_, i) => ({
            value: String(i),
            label: `Account ${i}`,
          })),
        },
      ]}
    />,
  )
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Account 11' }))
  expect(onChange).toHaveBeenCalledWith(['1', '11'])
})

it('keeps each panel on a page wired to its own labels, and names a checkbox list', () => {
  const fields = [
    { id: 'name', label: 'Name', type: 'string' as const, value: '' },
    {
      id: 'status',
      label: 'Status',
      type: 'options' as const,
      value: [],
      options: [{ value: 'active', label: 'Active' }],
    },
  ]
  const { container } = render(
    <>
      <FilterPanel fields={fields} />
      <FilterPanel fields={fields} />
    </>,
  )
  const ids = [...container.querySelectorAll('[id]')].map((el) => el.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const input of screen.getAllByRole('textbox')) expect(input).toHaveAccessibleName('Name')
  expect(screen.getAllByRole('group', { name: 'Status' })).toHaveLength(2)
})
