import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchField } from './search-field'

const wrapper = () => screen.getByRole('textbox').closest('label')!

describe('SearchField', () => {
  it('names the input with a label only a screen reader sees', () => {
    render(<SearchField label="Search chats" />)
    expect(screen.getByRole('textbox', { name: 'Search chats' })).toBeInTheDocument()
    expect(screen.getByText('Search chats')).toHaveClass('sr-only')
  })

  it('is the large size by default, and has a small and a medium', () => {
    const { rerender } = render(<SearchField label="Search" />)
    expect(wrapper()).toHaveClass('h-11')
    rerender(<SearchField label="Search" fieldSize="md" />)
    expect(wrapper()).toHaveClass('h-9')
    rerender(<SearchField label="Search" fieldSize="sm" />)
    expect(wrapper()).toHaveClass('h-8')
  })

  it('puts the caller’s classes on the box and on the input', () => {
    render(<SearchField label="Search" containerClassName="box" className="field" />)
    expect(wrapper()).toHaveClass('box')
    expect(screen.getByRole('textbox')).toHaveClass('field')
  })

  it('passes the input’s own props through', async () => {
    const onChange = vi.fn()
    render(<SearchField label="Search" placeholder="Find…" onChange={onChange} />)
    await userEvent.type(screen.getByPlaceholderText('Find…'), 'ab')
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
