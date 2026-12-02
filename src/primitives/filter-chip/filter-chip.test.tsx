import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterChip } from './filter-chip'

const chip = (label: string) => screen.getByText(label).parentElement!

describe('FilterChip', () => {
  it('shows a label, with its prefix and a colon', () => {
    render(<FilterChip label="Northwind Supply" prefix="Supplier" />)
    expect(screen.getByText('Supplier:')).toBeInTheDocument()
    expect(screen.getByText('Northwind Supply')).toBeInTheDocument()
  })

  it('writes a query’s prefix as it is, since it is already a phrase', () => {
    render(<FilterChip label="1042" tone="query" prefix="Order number contains" />)
    expect(screen.getByText('Order number contains')).toBeInTheDocument()
    expect(chip('1042')).toHaveClass('bg-brand-solid')
  })

  it('draws a custom value dashed, with a softer prefix', () => {
    render(<FilterChip label="Q3" tone="custom" prefix="Period" />)
    expect(chip('Q3')).toHaveClass('border-dashed')
    expect(screen.getByText('Period:')).toHaveClass('text-ink-soft')
  })

  it('lets a value sit on the panel or on a tint', () => {
    const { rerender } = render(<FilterChip label="Finance" />)
    expect(chip('Finance')).toHaveClass('bg-chip')
    rerender(<FilterChip label="Finance" on="tint" />)
    expect(chip('Finance')).toHaveClass('bg-panel-solid')
  })

  it('shows a count, zero included, with separators', () => {
    const { rerender } = render(<FilterChip label="Finance" count={1234} />)
    expect(screen.getByText('1,234')).toBeInTheDocument()
    rerender(<FilterChip label="Finance" count={0} />)
    expect(screen.getByText('0')).toBeInTheDocument()
    rerender(<FilterChip label="Finance" />)
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  it('cannot be removed unless asked to', () => {
    render(<FilterChip label="Finance" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('removes itself, naming the control after its prefix and label', async () => {
    const onRemove = vi.fn()
    const { rerender } = render(
      <FilterChip label="Finance" prefix="Team" onRemove={onRemove} className="mine" />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Remove Team Finance' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    expect(chip('Finance')).toHaveClass('mine', 'pr-0.5')
    rerender(<FilterChip label="Finance" onRemove={onRemove} />)
    expect(screen.getByRole('button', { name: 'Remove Finance' })).toBeInTheDocument()
    rerender(<FilterChip label="Finance" onRemove={onRemove} removeLabel="Clear team" />)
    expect(screen.getByRole('button', { name: 'Clear team' })).toHaveAttribute(
      'title',
      'Clear team',
    )
  })
})
