import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SuggestionList } from './suggestion-list'

const ITEMS = [{ text: 'Renewal terms', reason: 'Popular' }, { text: 'Contract renewal' }]
const base = {
  id: 'sg',
  label: 'Matches',
  items: ITEMS,
  query: 'renew',
  activeIndex: -1,
  onSelect: () => {},
  compact: false,
}

describe('SuggestionList', () => {
  it('is a listbox named by its heading', () => {
    render(<SuggestionList {...base} />)
    expect(screen.getByRole('listbox', { name: 'Matches' })).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  it('bolds the typed text where it occurs, and ignores case', () => {
    render(<SuggestionList {...base} query="RENEW" />)
    const bold = screen.getAllByText(/renew/i, { selector: 'strong' })
    expect(bold.map((b) => b.textContent)).toEqual(['Renew', 'renew'])
  })

  it('bolds nothing for an empty query, or one that is not there', () => {
    const { container, rerender } = render(<SuggestionList {...base} query="" />)
    expect(container.querySelector('strong')).toBeNull()
    rerender(<SuggestionList {...base} query="zzz" />)
    expect(container.querySelector('strong')).toBeNull()
  })

  it('marks the row under the keyboard', () => {
    render(<SuggestionList {...base} activeIndex={1} />)
    const options = screen.getAllByRole('option')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    expect(options[0]).toHaveAttribute('aria-selected', 'false')
  })

  it('picks on mousedown, before focus can leave the draft', () => {
    const onPick = vi.fn()
    render(<SuggestionList {...base} onSelect={onPick} />)
    const row = screen.getAllByRole('option')[0]
    const notPrevented = fireEvent.mouseDown(row)
    expect(notPrevented).toBe(false)
    expect(onPick).toHaveBeenCalledWith('Renewal terms')
  })

  it('shows reasons and a key hint, but not in the compact size', () => {
    const { rerender } = render(<SuggestionList {...base} />)
    expect(screen.getByText('Popular')).toBeInTheDocument()
    expect(screen.getByText(/accept/)).toBeInTheDocument()
    rerender(<SuggestionList {...base} compact />)
    expect(screen.queryByText('Popular')).not.toBeInTheDocument()
    expect(screen.queryByText(/accept/)).not.toBeInTheDocument()
  })

  it('opens upward by default, or downward', () => {
    const { container, rerender } = render(<SuggestionList {...base} />)
    expect(container.firstElementChild).toHaveClass('bottom-full')
    rerender(<SuggestionList {...base} placement="down" />)
    expect(container.firstElementChild).toHaveClass('top-full')
  })
})
