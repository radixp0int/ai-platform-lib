import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Textarea } from './textarea'

describe('Textarea', () => {
  it('is four rows tall unless told otherwise', () => {
    const { rerender } = render(<Textarea aria-label="Notes" />)
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('rows', '4')
    rerender(<Textarea aria-label="Notes" rows={8} />)
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute('rows', '8')
  })

  it('adds the caller’s class and passes other attributes through', () => {
    render(<Textarea aria-label="Notes" className="mine" placeholder="Say more" disabled />)
    const box = screen.getByRole('textbox', { name: 'Notes' })
    expect(box).toHaveClass('mine')
    expect(box).toHaveAttribute('placeholder', 'Say more')
    expect(box).toBeDisabled()
  })

  it('leaves no stray space when it has no class of its own', () => {
    render(<Textarea aria-label="Notes" />)
    expect(screen.getByRole('textbox').className.endsWith(' ')).toBe(false)
  })

  it('hands its element to a ref and takes typing', async () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(<Textarea aria-label="Notes" ref={ref} />)
    await userEvent.type(screen.getByRole('textbox'), 'hello')
    expect(ref.current?.value).toBe('hello')
  })
})
