import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DismissButton } from './dismiss-button'

describe('DismissButton', () => {
  it('is a 32px round button whose name is also its tooltip', () => {
    render(<DismissButton label="Dismiss saved notice" />)
    const button = screen.getByRole('button', { name: 'Dismiss saved notice' })
    expect(button).toHaveAttribute('title', 'Dismiss saved notice')
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('size-8', 'rounded-full')
    expect(button.querySelector('svg')).toBeInTheDocument()
  })

  it('takes a click, a class and inverse', async () => {
    const onClick = vi.fn()
    render(<DismissButton label="Dismiss" onClick={onClick} className="mine" inverse />)
    const button = screen.getByRole('button', { name: 'Dismiss' })
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(button).toHaveClass('mine', 'text-white')
  })
})
